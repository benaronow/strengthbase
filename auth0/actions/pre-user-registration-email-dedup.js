/**
 * Auth0 Action — Trigger: Pre User Registration. Name in Auth0: "Email Deduplication".
 *
 * Blocks an email/password (database) signup when ANY other account — Google,
 * Apple, or anything else — already uses that email. Social sign-ins never run
 * Pre User Registration; they're covered by post-login-social-email-dedup.js.
 *
 * Secrets (keys must match exactly):
 *   TENANT_DOMAIN       dev-2e7gg4jmhglyactk.us.auth0.com  (no https://)
 *   MGMT_CLIENT_ID      machine-to-machine app with read:users
 *   MGMT_CLIENT_SECRET
 *
 * Runtime: Node 22 (uses the built-in fetch; no dependencies needed).
 * This file is the source of truth: paste it into the Auth0 editor and Deploy.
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

exports.onExecutePreUserRegistration = async (event, api) => {
  if (event.connection.strategy !== "auth0") return;

  const email = (event.user.email ?? "").trim().toLowerCase();
  if (!email) return;

  const { TENANT_DOMAIN, MGMT_CLIENT_ID, MGMT_CLIENT_SECRET } = event.secrets;
  if (!TENANT_DOMAIN || !MGMT_CLIENT_ID || !MGMT_CLIENT_SECRET) {
    console.log("email-dedup: missing secret(s); allowing signup unchecked", {
      TENANT_DOMAIN: !!TENANT_DOMAIN,
      MGMT_CLIENT_ID: !!MGMT_CLIENT_ID,
      MGMT_CLIENT_SECRET: !!MGMT_CLIENT_SECRET,
    });
    return;
  }

  let existing;
  try {
    const tokenRes = await fetch(`https://${TENANT_DOMAIN}/oauth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: MGMT_CLIENT_ID,
        client_secret: MGMT_CLIENT_SECRET,
        audience: `https://${TENANT_DOMAIN}/api/v2/`,
        grant_type: "client_credentials",
      }),
    });
    const { access_token, error_description } = /** @type {any} */ (await tokenRes.json());
    if (!access_token)
      throw new Error(`management token: ${tokenRes.status} ${error_description ?? ""}`);

    const searchRes = await fetch(
      `https://${TENANT_DOMAIN}/api/v2/users-by-email?email=${encodeURIComponent(email)}`,
      { headers: { Authorization: `Bearer ${access_token}` } },
    );
    const users = /** @type {any} */ (await searchRes.json());
    // On a non-2xx, users-by-email returns an error object, not an array.
    if (!Array.isArray(users))
      throw new Error(`users-by-email: ${searchRes.status} ${users?.message ?? ""}`);
    existing = users;
  } catch (err) {
    // Fail open: the API rejects a duplicate email at account creation anyway,
    // so an Auth0 outage shouldn't block every signup. Logged for visibility.
    console.log("email-dedup: lookup failed; allowing signup unchecked:", errorMessage(err));
    return;
  }

  if (existing.length > 0) {
    const via = describeProviders(existing);
    api.access.deny(
      "duplicate_email",
      via
        ? `An account with this email already exists. Sign in with ${via} instead.`
        : "An account with this email already exists.",
    );
  }
};
