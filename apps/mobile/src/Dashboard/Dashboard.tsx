import { useProgram, useMe } from "@strengthbase/api-client";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "react-native-paper";
import { LogoPulse } from "../components/LogoPulse";
import { floatingTabBarClearance } from "../RootNavigator/TabNavigator/FloatingTabBar";
import { SPACING } from "../theme";
import { NoProgramPlaceholder } from "./NoProgramPlaceholder";
import { ProgramOverview } from "./ProgramOverview";

export const Dashboard = () => {
  const { data: curUser } = useMe();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { data: curProgram, isLoading: curProgramLoading } = useProgram();

  if (!curUser || curProgramLoading || (curUser.curProgram && !curProgram))
    return <LogoPulse />;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: SPACING.lg,
        paddingTop: SPACING.xl,
        paddingBottom: floatingTabBarClearance(insets.bottom + SPACING.xl),
      }}
    >
      {curProgram ? (
        <ProgramOverview program={curProgram} />
      ) : (
        <NoProgramPlaceholder />
      )}
    </View>
  );
};
