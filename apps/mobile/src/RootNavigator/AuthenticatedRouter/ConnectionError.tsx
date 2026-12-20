import { View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { SPACING } from "../../theme";

interface Props {
  title?: string;
  message?: string;
  onRetry?: () => void;
  onLogout?: () => void;
}

// Full-screen error state for the signed-in shell. Always offers a way out so
// a bad session can never trap the user.
export const ConnectionError = ({
  title = "Something went wrong",
  message = "Please try again.",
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
      <Text style={{ fontSize: 28, fontWeight: "700", textAlign: "center" }}>
        {title}
      </Text>
      <Text style={{ textAlign: "center", color: colors.onSurfaceDisabled }}>
        {message}
      </Text>
      {onRetry ? (
        <Button mode="contained" onPress={onRetry}>
          Try again
        </Button>
      ) : null}
      {onLogout && onRetry ? (
        <Button
          mode="text"
          textColor={colors.error}
          onPress={onLogout}
          compact
          labelStyle={{ marginVertical: 0 }}
        >
          Log out
        </Button>
      ) : onLogout ? (
        <Button mode="contained" onPress={onLogout}>
          Back to sign in
        </Button>
      ) : null}
    </View>
  );
};
