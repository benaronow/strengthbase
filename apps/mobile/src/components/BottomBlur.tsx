import MaskedViewBase from "@react-native-masked-view/masked-view";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import type { ComponentType, ReactElement } from "react";
import { StyleSheet, type ViewProps } from "react-native";

// masked-view's bundled types extend React Native's NativeMethods, which RN
// 0.87 removed, so they no longer type-check. Same component, typed here.
const MaskedView = MaskedViewBase as unknown as ComponentType<
  ViewProps & { maskElement: ReactElement }
>;

interface Props {
  // Total height of the blur, including the fade-in at its top edge. Size it
  // to clear whatever floats above it (tab pill, pager bar, …).
  height: number;
}

export const BottomBlur = ({ height }: Props) => (
  <MaskedView
    pointerEvents="none"
    style={{
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height,
    }}
    maskElement={
      <LinearGradient
        style={StyleSheet.absoluteFill}
        colors={["transparent", "black"]}
        locations={[0, 0.85]}
      />
    }
  >
    <BlurView
      intensity={70}
      tint="dark"
      blurMethod="dimezisBlurView"
      style={StyleSheet.absoluteFill}
    />
  </MaskedView>
);
