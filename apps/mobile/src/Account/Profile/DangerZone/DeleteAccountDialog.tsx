import { useMe } from "@strengthbase/api-client";
import { useState } from "react";
import { View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { ConfirmationDialog } from "../../../components/ConfirmationDialog";
import { useDeleteAccount } from "../../../RootNavigator/AuthenticatedRouter/useDeleteAccount";
import { FONT, SPACING } from "../../../theme";

interface Props {
  open: boolean;
  onClose: () => void;
}

export const DeleteAccountDialog = ({ open, onClose }: Props) => {
  const { data: curUser } = useMe();
  const { deleteAccount, deleting } = useDeleteAccount();
  const [error, setError] = useState("");
  const { colors } = useTheme();

  const handleDelete = async () => {
    if (!curUser?._id) {
      setError("User not found");
      return;
    }
    setError("");
    try {
      await deleteAccount();
    } catch {
      setError("Failed to delete account.");
    }
  };

  return (
    <ConfirmationDialog
      open={open}
      onClose={onClose}
      title="Delete Account"
      destructive
      onConfirm={handleDelete}
      confirming={deleting}
    >
      <View style={{ gap: SPACING.sm, width: "100%" }}>
        <Text
          style={{
            color: colors.onSurface,
            fontSize: FONT.base,
          }}
        >
          Are you sure you want to delete your account?
        </Text>
        <Text
          style={{
            color: colors.onSurface,
            fontSize: FONT.base,
            fontWeight: "700",
          }}
        >
          This action is permanent and cannot be undone. All your data will be
          lost.
        </Text>
        {error !== "" && (
          <Text style={{ color: colors.error, fontSize: FONT.sm }}>
            {error}
          </Text>
        )}
      </View>
    </ConfirmationDialog>
  );
};
