import { useIsFocused } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { Image, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { space } from "../../theme/tokens";
import { Logo } from "../common/Logo";

const SHADE = "rgba(11, 21, 51, 0.4)"; // keeps the button and the phone's status bar readable
const LOGO = 72;

/** The top of the welcome screen: a photo behind the status bar, with the logo on its edge. Photo: Lobiya, Pexels. */
export function CampusPhoto({ action }: { action: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const focused = useIsFocused();
  return (
    <View style={{ paddingBottom: LOGO / 2 }}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={{ height: insets.top + (height < 640 ? 96 : height * 0.27) }}>
        <Image source={require("../../../assets/campus.jpg")} style={{ width: "100%", height: "100%" }} resizeMode="cover" accessible={false} />
        <View style={{ position: "absolute", inset: 0, backgroundColor: SHADE }} />
        <View style={{ position: "absolute", top: insets.top, right: space.s }}>{action}</View>
      </View>
      <View style={{ position: "absolute", left: space.screen, bottom: 0 }}><Logo size={LOGO} /></View>
    </View>
  );
}
