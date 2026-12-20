import { HeaderHeightContext } from "@react-navigation/elements";
import { useContext, useEffect, useRef } from "react";
import { Animated, Easing, View } from "react-native";
import { useTheme } from "react-native-paper";
import { env } from "../config/env";

const LOGO_SIZE = 50;
const PULSE_SCALE = 1.12;
// A heartbeat: a quick swell, a slower settle, then a short rest.
const SWELL_DURATION = 220;
const SETTLE_DURATION = 680;
const REST_DURATION = 250;

export const LogoSpinner = ({
  inline = false,
  transparent = false,
}: { inline?: boolean; transparent?: boolean } = {}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const { colors } = useTheme();

  useEffect(() => {
    if (env.e2e) {
      opacity.setValue(1);
      return;
    }
    const loop = Animated.loop(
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
    Animated.timing(opacity, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
    return () => loop.stop();
  }, [scale, opacity]);

  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const offsetY = inline ? 0 : -headerHeight / 2;

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: transparent ? undefined : colors.background,
      }}
    >
      <Animated.Image
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        source={require("../../assets/logo.png")}
        style={{
          height: LOGO_SIZE,
          width: LOGO_SIZE,
          opacity,
          transform: [{ translateY: offsetY }, { scale }],
        }}
      />
    </View>
  );
};
