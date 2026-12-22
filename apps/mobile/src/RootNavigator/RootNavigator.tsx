import {
  DarkTheme as NavDarkTheme,
  DefaultTheme as NavLightTheme,
  NavigationContainer,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useAuth0 } from "react-native-auth0";
import { useTheme } from "react-native-paper";
import { LogoPulse } from "../components/LogoPulse";
import { useThemePreference } from "../providers/ThemeProvider";
import { Welcome } from "../Welcome";
import { AuthenticatedRouter } from "./AuthenticatedRouter";
import { navigationRef } from "./navigationRef";

const AuthStack = createNativeStackNavigator();

export const RootNavigator = () => {
  const { user, isLoading } = useAuth0();
  const { colors } = useTheme();
  const { scheme } = useThemePreference();

  if (isLoading) return <LogoPulse />;

  const baseNavTheme = scheme === "dark" ? NavDarkTheme : NavLightTheme;
  const navTheme = {
    ...baseNavTheme,
    colors: {
      ...baseNavTheme.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surfaceVariant,
      text: colors.onSurface,
      border: colors.surfaceVariant,
      notification: colors.secondary,
    },
  };

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme}>
      {user ? (
        <AuthenticatedRouter />
      ) : (
        <AuthStack.Navigator>
          <AuthStack.Screen
            name="Welcome"
            component={Welcome}
            options={{ headerShown: false }}
          />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
};
