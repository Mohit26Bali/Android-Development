import { View } from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "../components/common/Button";
import { Icon } from "../components/common/Icon";
import { Txt } from "../components/common/Txt";
import { CertaintyPanel } from "../components/panel/CertaintyPanel";
import type { ScreenProps } from "../navigation/types";
import { INK } from "../theme/color";
import { space } from "../theme/tokens";
import { createStyles } from "../theme/useTheme";

/** Sent = the route's full colour. Still on the phone = dark, like every other thing that is not certain yet. */
export function ReportSentScreen({ navigation, route: { params } }: ScreenProps<"ReportSent">) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const saved = params.id === null;
  return (
    <View style={s.screen}>
      <CertaintyPanel color={params.color} confidence={saved ? "SCHEDULED" : "LIVE"} style={[s.panel, { paddingTop: insets.top + space.xxl }]}>
        <Animated.View entering={ZoomIn.duration(260)} style={s.icon}>
          <Icon name={saved ? "cloud-upload-outline" : "check-bold"} size={56} color={saved ? INK : params.color} />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(120).duration(260)} style={s.text} accessibilityLiveRegion="polite">
          <Txt variant="number" tone="onRoute" accessibilityRole="header">{saved ? "Saved on this phone" : `Report ${params.id} sent`}</Txt>
          <Txt tone="onRoute">{params.message}</Txt>
        </Animated.View>
      </CertaintyPanel>
      <View style={[s.buttons, { paddingBottom: insets.bottom + space.l }]}>
        <Button label="Done" onPress={() => navigation.goBack()} />
        <Button kind="secondary" label="See all reports" onPress={() => navigation.popTo("Tabs", { screen: "Alerts" })} />
      </View>
    </View>
  );
}

const useStyles = createStyles(() => ({
  screen: { flex: 1 },
  panel: { flex: 1, justifyContent: "center", paddingHorizontal: space.screen, paddingBottom: space.xxl, gap: space.xl, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  icon: { width: 104, height: 104, borderRadius: 52, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  text: { gap: space.m },
  buttons: { padding: space.screen, gap: space.s },
}));
