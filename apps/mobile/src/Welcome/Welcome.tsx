import { useEffect } from "react";
import { View } from "react-native";
import { useAuth0, WebAuthError, WebAuthErrorCodes } from "react-native-auth0";
import { Button, Text } from "react-native-paper";
import { env } from "../config/env";
import { useSnackbar } from "../providers/SnackbarProvider";
import { FONT, RADIUS, SPACING } from "../theme";

// On iOS the SDK wraps the Action's message in its own text, ending with
// "CAUSE: <message>". Keep just the message.
const actionMessage = (raw: string): string => {
  const marker = "CAUSE:";
  const i = raw.lastIndexOf(marker);
  return (i >= 0 ? raw.slice(i + marker.length) : raw).trim();
};

export const Welcome = () => {
  const { authorize, loginWithPasswordRealm, isLoading, error } = useAuth0();
  const { showSnackbar } = useSnackbar();

  useEffect(() => {
    if (!error) return;
    const webAuthError = error instanceof WebAuthError ? error : undefined;
    if (webAuthError?.type === WebAuthErrorCodes.USER_CANCELLED) {
      showSnackbar("Sign-in canceled.", "error");
      return;
    }
    // An Auth0 Action that denies the login (e.g. an email already used by
    // another account) arrives as access_denied with a user-facing message.
    const deniedMessage =
      webAuthError?.type === WebAuthErrorCodes.ACCESS_DENIED
        ? actionMessage(webAuthError.message)
        : "";
    showSnackbar(
      deniedMessage || "Couldn't sign you in. Please try again.",
      "error",
    );
  }, [error, showSnackbar]);

  const onLogin = () =>
    authorize({
      audience: env.auth0Audience,
      scope: "openid profile email offline_access",
      additionalParameters: { prompt: "select_account" },
    });

  // Dev-build-only: non-interactive password-realm login for the dedicated E2E
  // user, so Maestro can authenticate without driving the Auth0 browser sheet.
  // Gated by env.e2e (only set when launched via the `start:e2e` script), so it
  // never renders for real users.
  const showE2eLogin = env.e2e;
  const onE2eLogin = () =>
    loginWithPasswordRealm({
      username: env.e2eEmail,
      password: env.e2ePassword,
      realm: "Username-Password-Authentication",
      audience: env.auth0Audience,
      scope: "openid profile email offline_access",
    });

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: SPACING.xl,
        padding: SPACING.xl,
      }}
    >
      <Text style={{ fontSize: 32, fontWeight: "700" }}>Strengthbase</Text>
      <Button
        mode="contained"
        onPress={onLogin}
        loading={isLoading}
        disabled={isLoading}
        style={{ minWidth: 180, borderRadius: RADIUS.md }}
        contentStyle={{ paddingVertical: SPACING.xs }}
        labelStyle={{ fontSize: FONT.base, fontWeight: "600" }}
      >
        Log in
      </Button>
      {showE2eLogin && (
        <Button
          mode="outlined"
          onPress={onE2eLogin}
          disabled={isLoading}
          style={{ minWidth: 180, borderRadius: RADIUS.md }}
          contentStyle={{ paddingVertical: SPACING.xs }}
          labelStyle={{ fontSize: FONT.base, fontWeight: "600" }}
        >
          E2E Sign In
        </Button>
      )}
    </View>
  );
};
