import { View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { FONT, RADIUS, SPACING } from "../../theme";

interface Props {
  message?: string;
  onRetry?: () => void;
  onLogout?: () => void;
}

// Full-screen error state for the signed-in shell. Always offers a way out
// (log out) so a bad session can never trap the user on a spinner or error.
export const ConnectionError = ({
  message = "Something went wrong. Please try again.",
  onRetry,
  onLogout,
}: Props) => {
  const { colors } = useTheme();

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: SPACING.xl,
        padding: SPACING.xl,
        backgroundColor: colors.background,
      }}
    >
      <Text style={{ fontSize: FONT.lg, textAlign: "center" }}>{message}</Text>
      <View style={{ alignItems: "center", gap: SPACING.sm }}>
        {onRetry ? (
          <Button
            mode="contained"
            onPress={onRetry}
            style={{ minWidth: 180, borderRadius: RADIUS.md }}
            contentStyle={{ paddingVertical: SPACING.xs }}
            labelStyle={{ fontSize: FONT.base, fontWeight: "600" }}
          >
            Try again
          </Button>
        ) : null}
        {onLogout ? (
          <Button
            mode={onRetry ? "text" : "contained"}
            onPress={onLogout}
            textColor={onRetry ? colors.error : undefined}
            style={{ minWidth: 180, borderRadius: RADIUS.md }}
            contentStyle={{ paddingVertical: SPACING.xs }}
            labelStyle={{ fontSize: FONT.base, fontWeight: "600" }}
          >
            {onRetry ? "Log out" : "Back to sign in"}
          </Button>
        ) : null}
      </View>
    </View>
  );
};
