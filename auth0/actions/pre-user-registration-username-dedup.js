/**
 * Auth0 Action — Trigger: Pre User Registration. Name in Auth0: "Username Deduplication".
 *
 * Rejects an email/password (database) signup whose username is already taken
 * in MongoDB, the source of truth for usernames. Calls the API's internal
 * endpoint GET /internal/username-available. Fails closed: if the check can't
 * be made, the signup is refused with a "try again" message, so a taken
 * username is never let through.
 *
 * Secrets (keys must match exactly):
 *   API_BASE_URL          https://api.strengthbase.app  (no trailing slash)
 *   INTERNAL_API_SECRET   same value as the Fly secret INTERNAL_API_SECRET
 *
 * Runtime: Node 22 (uses the built-in fetch; no dependencies needed).
 * This file is the source of truth: paste it into the Auth0 editor and Deploy.
 */

// Caught values are untyped; normalize to a string for logging.
const errorMessage = (/** @type {unknown} */ err) =>
  err instanceof Error ? err.message : String(err);

exports.onExecutePreUserRegistration = async (event, api) => {
  if (event.connection.strategy !== "auth0") return;

  const username = (event.user.username ?? "").trim();
  if (!username) return;

  const base = (event.secrets.API_BASE_URL ?? "").replace(/\/+$/, "");

  let available;
  try {
    const res = await fetch(
      `${base}/internal/username-available?username=${encodeURIComponent(username)}`,
      { headers: { "x-internal-secret": event.secrets.INTERNAL_API_SECRET ?? "" } },
    );
    if (!res.ok) throw new Error(`username check returned ${res.status}`);
    ({ available } = /** @type {any} */ (await res.json()));
  } catch (err) {
    console.log("username-dedup: check failed:", errorMessage(err));
    api.access.deny(
      "username_check_failed",
      "Unable to verify username right now. Please try again.",
    );
    return;
  }

  if (!available) {
    api.access.deny(
      "duplicate_username",
      "That username is already taken. Please choose another.",
    );
  }
};
