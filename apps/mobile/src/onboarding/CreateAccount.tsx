import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Keyboard,
  ScrollView,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { isAxiosError } from "axios";
import { useAuth0 } from "react-native-auth0";
import { useAuth0Profile, useCreateUser } from "@strengthbase/api-client";
import type {
  TimerSettings,
  UserConflictField,
  UserConflictResponse,
} from "@strengthbase/shared";
import {
  ActivityIndicator,
  Button,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useThemePreference } from "../providers/ThemeProvider";
import { AppTextInput } from "../components/inputs";
import { SPACING } from "../theme";
import { useSnackbar } from "../providers/SnackbarProvider";
import { useLogout } from "../RootNavigator/AuthenticatedRouter/useLogout";
import { SectionCard } from "../components/SectionCard";

const DEFAULT_TIMER_SETTINGS: TimerSettings = {
  presets: { 0: 120, 1: 150, 2: 180, 3: 210, 4: 240 },
  defaultEnabled: true,
  defaultTime: 120,
  exerciseOverrides: {},
  notify: true,
  alarm: "alarm_1",
};

// Which unique field a failed create collided on, if the API said so.
const conflictField = (e: unknown): UserConflictField | undefined => {
  if (!isAxiosError<UserConflictResponse>(e) || e.response?.status !== 409)
    return undefined;
  const field = e.response.data?.field;
  return field === "email" || field === "username" ? field : undefined;
};

export const CreateAccount = () => {
  const { user } = useAuth0();
  const { colors } = useTheme();
  const { showSnackbar } = useSnackbar();
  const logout = useLogout();
  const { send: createUser, isLoading: creating } = useCreateUser();
  const { scheme } = useThemePreference();

  const isNonConnectionUser = useMemo(
    () => user?.sub?.startsWith("auth0|") ?? false,
    [user?.sub],
  );
  const { data: profile, isLoading: profileLoading } =
    useAuth0Profile(isNonConnectionUser);

  const email = user?.email ?? "";
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [emailError, setEmailError] = useState("");
  const [usernameError, setUsernameError] = useState("");

  const onUsernameChange = useCallback((value: string) => {
    setUsername(value);
    setUsernameError("");
  }, []);

  useEffect(() => {
    if (isNonConnectionUser && profile?.username) setUsername(profile.username);
  }, [isNonConnectionUser, profile?.username]);

  const canSubmit =
    fullName.trim() !== "" &&
    username.trim() !== "" &&
    email !== "" &&
    !creating;

  const handleCreate = useCallback(async () => {
    if (!user?.sub) return;
    setEmailError("");
    setUsernameError("");
    try {
      await createUser({
        auth0Id: user.sub,
        email,
        username: username.trim(),
        fullName: fullName.trim(),
        timer: { settings: DEFAULT_TIMER_SETTINGS },
      });
    } catch (e) {
      const field = conflictField(e);
      if (field === "email") {
        // Email comes from the sign-in provider and can't be edited here, so
        // point the user back to the account they already have.
        setEmailError(
          "An account with this email already exists. Log out and sign in the way you did originally.",
        );
      } else if (field === "username") {
        // Database-connection users' usernames are fixed at Auth0 signup and
        // the field is locked, so they can't just pick another one here.
        setUsernameError(
          isNonConnectionUser
            ? "That username is already taken. Log out and sign up again with a different username."
            : "That username is already taken. Try another one.",
        );
      } else {
        showSnackbar("Failed to create account.", "error");
      }
    }
  }, [
    user?.sub,
    email,
    username,
    fullName,
    createUser,
    showSnackbar,
    isNonConnectionUser,
  ]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View
          style={{
            flexGrow: 1,
            justifyContent: "center",
            gap: SPACING.xl,
            padding: SPACING.xl,
          }}
        >
          <Text
            style={{ fontSize: 28, fontWeight: "700", textAlign: "center" }}
          >
            Finish your account
          </Text>
          <SectionCard>
            <AppTextInput
              label="Full Name"
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="none"
            />
            <AppTextInput
              label="Email"
              value={email}
              error={emailError}
              disabled
              theme={{
                colors: {
                  surfaceDisabled:
                    scheme === "dark" ? colors.surfaceVariant : "white",
                },
              }}
            />
            <AppTextInput
              label="Username"
              value={username}
              error={usernameError}
              onChangeText={onUsernameChange}
              autoCapitalize="none"
              autoCorrect={false}
              disabled={isNonConnectionUser}
              right={
                !isNonConnectionUser && profileLoading ? (
                  <TextInput.Icon
                    icon={() => <ActivityIndicator size={18} />}
                  />
                ) : undefined
              }
              theme={{
                colors: {
                  surfaceDisabled:
                    scheme === "dark" ? colors.surfaceVariant : "white",
                },
              }}
            />
            <View style={{ gap: SPACING.sm, marginTop: SPACING.sm }}>
              <Button
                mode="contained"
                onPress={handleCreate}
                loading={creating}
                disabled={!canSubmit}
              >
                Create account
              </Button>
              <Button mode="text" textColor={colors.error} onPress={logout}>
                Log out
              </Button>
            </View>
          </SectionCard>
        </View>
      </TouchableWithoutFeedback>
    </ScrollView>
  );
};
