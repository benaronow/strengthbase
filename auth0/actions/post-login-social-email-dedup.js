/**
 * Auth0 Action — Trigger: Post Login. Name in Auth0: "Social Email Deduplication".
 *
 * Pre User Registration never runs for social sign-ins (Google, Apple, …), so a
 * first-time social login with an email that already belongs to another
 * account would otherwise create a duplicate Auth0 user. On a social
 * account's FIRST login this looks for other accounts with the same email; if
 * any exist it deletes the just-created duplicate and denies the login with a
 * message naming the sign-in method to use. The app shows that message.
 *
 * Accounts created before this Action existed are unaffected (it only acts on
 * logins_count === 1). Apple "Hide My Email" relay addresses never match a
 * real address, so those sign-ins pass through.
 *
 * Secrets (keys must match exactly):
 *   TENANT_DOMAIN       dev-2e7gg4jmhglyactk.us.auth0.com  (no https://)
 *   MGMT_CLIENT_ID      machine-to-machine app with read:users + delete:users
 *   MGMT_CLIENT_SECRET
 *
 * Runtime: Node 22 (uses the built-in fetch; no dependencies needed).
 * Add it to the Login flow. This file is the source of truth: paste it into
 * the Auth0 editor and Deploy.
 */

// Caught values are untyped; normalize to a string for logging.
const errorMessage = (/** @type {unknown} */ err) =>
  err instanceof Error ? err.message : String(err);

const PROVIDER_NAMES = {
  "google-oauth2": "Google",
  apple: "Apple",
  auth0: "email and password",
};

const describeProviders = (users) => {
  const names = new Set();
  for (const u of users)
    for (const i of u.identities ?? [])
      names.add(PROVIDER_NAMES[i.provider] ?? i.provider);
  return [...names].join(" or ");
};

exports.onExecutePostLogin = async (event, api) => {
  // Database signups are already checked in Pre User Registration.
  if (event.connection.strategy === "auth0") return;
  // Only a brand-new account's first login.
  if ((event.stats?.logins_count ?? 0) > 1) return;

  const email = (event.user.email ?? "").trim().toLowerCase();
  if (!email) return;

  const { TENANT_DOMAIN, MGMT_CLIENT_ID, MGMT_CLIENT_SECRET } = event.secrets;
  if (!TENANT_DOMAIN || !MGMT_CLIENT_ID || !MGMT_CLIENT_SECRET) {
    console.log("social-email-dedup: missing secret(s); allowing login unchecked", {
      TENANT_DOMAIN: !!TENANT_DOMAIN,
      MGMT_CLIENT_ID: !!MGMT_CLIENT_ID,
      MGMT_CLIENT_SECRET: !!MGMT_CLIENT_SECRET,
    });
    return;
  }

  const base = `https://${TENANT_DOMAIN}/api/v2`;
  let token;
  let others;
  try {
    const tokenRes = await fetch(`https://${TENANT_DOMAIN}/oauth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: MGMT_CLIENT_ID,
        client_secret: MGMT_CLIENT_SECRET,
        audience: `${base}/`,
        grant_type: "client_credentials",
      }),
    });
    const { access_token, error_description } = /** @type {any} */ (await tokenRes.json());
    if (!access_token)
      throw new Error(`management token: ${tokenRes.status} ${error_description ?? ""}`);
    token = access_token;

    const searchRes = await fetch(
      `${base}/users-by-email?email=${encodeURIComponent(email)}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    const users = /** @type {any} */ (await searchRes.json());
    if (!Array.isArray(users))
      throw new Error(`users-by-email: ${searchRes.status} ${users?.message ?? ""}`);
    others = users.filter((u) => u.user_id !== event.user.user_id);
  } catch (err) {
    // Fail open: the API still rejects a duplicate email at account creation,
    // so an Auth0 outage shouldn't block every new social sign-in.
    console.log("social-email-dedup: lookup failed; allowing login unchecked:", errorMessage(err));
    return;
  }

  if (others.length === 0) return;

  // Remove the duplicate Auth0 user this login just created, so a later retry
  // starts clean and no orphaned account is left behind.
  try {
    const delRes = await fetch(
      `${base}/users/${encodeURIComponent(event.user.user_id)}`,
      { method: "DELETE", headers: { Authorization: `Bearer ${token}` } },
    );
    if (!delRes.ok) console.log("social-email-dedup: delete returned", delRes.status);
  } catch (err) {
    console.log("social-email-dedup: delete failed:", errorMessage(err));
  }

  const via = describeProviders(others);
  api.access.deny(
    via
      ? `An account with this email already exists. Sign in with ${via} instead.`
      : "An account with this email already exists.",
  );
};
