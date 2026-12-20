import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import UserModel from "@strengthbase/shared/models/user";
import { startDb, stopDb, clearDb, buildTestApp } from "./helpers";

beforeAll(async () => {
  await startDb();
  // Unique indexes must exist for the duplicate-key path to be exercised.
  await UserModel.syncIndexes();
});
afterAll(stopDb);
afterEach(clearDb);

const timer = { settings: { presets: { 0: 120, 1: 150, 2: 180, 3: 210, 4: 240 } } };

const existing = {
  auth0Id: "google-oauth2|existing",
  email: "taken@example.com",
  username: "taken",
  fullName: "Existing User",
  timer,
};

const signup = (
  sub: string,
  body: { email: string; username: string; fullName?: string },
) =>
  buildTestApp(sub).then((app) =>
    app.inject({
      method: "POST",
      url: "/users",
      payload: { fullName: "New User", timer, ...body },
    }),
  );

describe("POST /users — conflicts", () => {
  it("creates a user when email and username are free", async () => {
    const res = await signup("apple|new", {
      email: "new@example.com",
      username: "newuser",
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      auth0Id: "apple|new",
      email: "new@example.com",
      username: "newuser",
    });
  });

  it("returns 409 with field=email when the email is taken", async () => {
    await UserModel.create(existing);
    const res = await signup("apple|new", {
      email: existing.email,
      username: "different",
    });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toEqual({
      error: "A user with this email already exists.",
      field: "email",
    });
  });

  it("returns 409 with field=username when the username is taken", async () => {
    await UserModel.create(existing);
    const res = await signup("apple|new", {
      email: "different@example.com",
      username: existing.username,
    });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toEqual({
      error: "A user with this username already exists.",
      field: "username",
    });
  });

  it("reports email first when both are taken", async () => {
    await UserModel.create(existing);
    const res = await signup("apple|new", {
      email: existing.email,
      username: existing.username,
    });
    expect(res.statusCode).toBe(409);
    expect(res.json().field).toBe("email");
  });

  it("trims the username before checking for a conflict", async () => {
    await UserModel.create(existing);
    const res = await signup("apple|new", {
      email: "different@example.com",
      username: `  ${existing.username}  `,
    });
    expect(res.statusCode).toBe(409);
    expect(res.json().field).toBe("username");
  });
});
