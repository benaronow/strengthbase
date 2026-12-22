import { HeaderHeightContext } from "@react-navigation/elements";
import { useContext, useEffect } from "react";
import { Animated, Easing, View } from "react-native";
import { useTheme } from "react-native-paper";
import { env } from "../config/env";

const LOGO_SIZE = 50;
const PULSE_SCALE = 1.2;
// A heartbeat: a quick swell, a slower settle, then a short rest.
const SWELL_DURATION = 220;
const SETTLE_DURATION = 680;
const REST_DURATION = 250;

// One pulse shared by every LogoPulse, so the launch screens hand off to each
// other mid-beat instead of restarting the animation.
const scale = new Animated.Value(1);
let loop: Animated.CompositeAnimation | null = null;
let users = 0;

const startPulse = () => {
  users += 1;
  if (loop) return;
  loop = Animated.loop(
    Animated.sequence([
      Animated.timing(scale, {
        toValue: PULSE_SCALE,
        duration: SWELL_DURATION,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: SETTLE_DURATION,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.delay(REST_DURATION),
    ]),
  );
  loop.start();
};

// Deferred so a launch screen unmounting and the next one mounting in the
// same commit doesn't stop and restart the loop.
const stopPulse = () => {
  users -= 1;
  setTimeout(() => {
    if (users > 0 || !loop) return;
    loop.stop();
    loop = null;
    scale.setValue(1);
  }, 0);
};

// Page loading state: the splash screen's rounded logo, pulsing. Used for
// whole-page loads (so app launch carries straight on from the splash); loads
// inside part of a page use LogoSpinner.
export const LogoPulse = () => {
  const { colors } = useTheme();

  useEffect(() => {
    if (env.e2e) return;
    startPulse();
    return stopPulse;
  }, []);

  const headerHeight = useContext(HeaderHeightContext) ?? 0;

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.background,
      }}
    >
      {/* No fade-in: the splash screen is already showing this logo. */}
      <Animated.Image
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        source={require("../../assets/logo-rounded.png")}
        style={{
          height: LOGO_SIZE,
          width: LOGO_SIZE,
          transform: [{ translateY: -headerHeight / 2 }, { scale }],
        }}
      />
    </View>
  );
};
