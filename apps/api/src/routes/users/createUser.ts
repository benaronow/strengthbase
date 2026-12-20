import type { FastifyReply } from "fastify";
import UserModel from "@strengthbase/shared/models/user";
import type {
  User,
  UserConflictField,
  UserConflictResponse,
} from "@strengthbase/shared";

const CONFLICT_MESSAGES: Record<UserConflictField, string> = {
  email: "A user with this email already exists.",
  username: "A user with this username already exists.",
};

const sendConflict = (reply: FastifyReply, field: UserConflictField) =>
  reply.code(409).send({
    error: CONFLICT_MESSAGES[field],
    field,
  } satisfies UserConflictResponse);

// Maps a MongoDB duplicate-key error (E11000) on a user-facing unique field to
// that field; anything else (including auth0Id) returns undefined.
const duplicateKeyField = (error: unknown): UserConflictField | undefined => {
  const e = error as { code?: number; keyPattern?: Record<string, unknown> };
  if (e?.code !== 11000 || !e.keyPattern) return undefined;
  if ("email" in e.keyPattern) return "email";
  if ("username" in e.keyPattern) return "username";
  return undefined;
};

export const createUser = async ({
  reply,
  body,
  sub,
}: {
  reply: FastifyReply;
  body: Partial<User>;
  sub: string;
}) => {
  try {
    // Force the auth0Id to the authenticated caller — never trust the body.
    const incoming: Partial<User> = { ...body, auth0Id: sub };

    const trimmedUsername =
      typeof incoming.username === "string" ? incoming.username.trim() : "";
    const trimmedName =
      typeof incoming.fullName === "string" ? incoming.fullName.trim() : "";

    // All three are required by the schema; reject up front with a clear
    // message rather than letting Mongoose validation throw a 500.
    if (!trimmedName || !trimmedUsername || !incoming.email)
      return reply.code(400).send({
        error: "Full name, username, and email are required",
      });
    incoming.username = trimmedUsername;
    incoming.fullName = trimmedName;

    const existingUser = await UserModel.findOne({
      auth0Id: incoming.auth0Id,
    });
    if (existingUser)
      return reply.code(400).send({ error: "User already exists" });

    // The DB is the source of truth for usernames/emails — reject taken
    // ones with a friendly 409 (naming the field) instead of a duplicate-key
    // 500. Email is checked first: it can't be edited on the client, so it's
    // the more fundamental conflict to report.
    if (await UserModel.exists({ email: incoming.email }))
      return sendConflict(reply, "email");
    if (await UserModel.exists({ username: trimmedUsername }))
      return sendConflict(reply, "username");

    const newUser = await UserModel.create(incoming);
    return newUser;
  } catch (error) {
    // A concurrent signup can slip past the checks above and hit the unique
    // index instead; report it the same way.
    const field = duplicateKeyField(error);
    if (field) return sendConflict(reply, field);
    console.error("Failed to create user:", error);
    return reply.code(500).send({ error: "Failed to create user" });
  }
};
