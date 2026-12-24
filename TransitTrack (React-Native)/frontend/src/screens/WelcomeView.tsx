import { useNavigation } from "@react-navigation/native";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "../components/common/Button";
import { Txt } from "../components/common/Txt";
import { CertaintyPanel } from "../components/panel/CertaintyPanel";
import { ExampleLine, useExample } from "../components/welcome/ExampleLine";
import { useSession } from "../state/sessionStore";
import { space } from "../theme/tokens";
import { createStyles } from "../theme/useTheme";

const COLOR = "#0A6F7D";

/** Shown until a stop is chosen. */
export function WelcomeView() {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const scene = useExample();
  const signedIn = useSession((x) => !!x.token);
  return (
    <ScrollView contentContainerStyle={s.page}>
      <CertaintyPanel color={COLOR} confidence={scene.vehicle.confidence} style={[s.panel, { paddingTop: insets.top + space.xl }]}>
        <Txt variant="label" tone="onRouteMuted">TransitTrack</Txt>
        <Txt variant="number" tone="onRoute" style={s.title} accessibilityRole="header" maxFontSizeMultiplier={1.3}>Is your bus really coming?</Txt>
        <View style={s.example}>
          <Txt variant="label" tone="onRouteMuted">Example</Txt>
          <ExampleLine scene={scene} color={COLOR} />
        </View>
      </CertaintyPanel>
      <View style={s.body}>
        <Txt>This app tells you when your bus comes, and how sure it is. The stronger the colour, the more we know.</Txt>
        <Button label="Choose my stop" icon="bus-stop" onPress={() => navigation.navigate("PickCommute")} />
        {signedIn ? null : <Button kind="secondary" label="I already have an account" onPress={() => navigation.navigate("SignIn")} />}
      </View>
    </ScrollView>
  );
}

const useStyles = createStyles(() => ({
  page: { flexGrow: 1 },
  panel: { flexGrow: 1, paddingHorizontal: space.screen, paddingBottom: space.xl, gap: space.m, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  title: { fontSize: 46, lineHeight: 50 },
  example: { flexGrow: 1, justifyContent: "center", gap: space.xs, paddingTop: space.xl },
  body: { padding: space.screen, gap: space.l },
}));
