import { useEffect } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "../components/common/Button";
import { RouteBadge } from "../components/common/RouteBadge";
import { Screen } from "../components/common/Screen";
import { ErrorState, SkeletonRows } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { SimulatedTag } from "../components/demo/SimulatedTag";
import { MiniLine } from "../components/line/MiniLine";
import { CertaintyPanel } from "../components/panel/CertaintyPanel";
import { RideSetup } from "../components/ride/RideSetup";
import { endText, rideSentence } from "../components/ride/rideText";
import { useRoute, useRouteStops } from "../hooks/queries";
import type { ScreenProps } from "../navigation/types";
import { messageOf } from "../services/ApiError";
import { stopSharing } from "../services/rideSharer";
import { useRide } from "../state/rideStore";
import { useSession } from "../state/sessionStore";
import { certaintyColor } from "../theme/color";
import { space, TOUCH } from "../theme/tokens";
import { createStyles } from "../theme/useTheme";

/** "I'm on board": explain, share, say thank you. The panel lights up once others can see the bus. */
export function RideScreen({ navigation, route: { params } }: ScreenProps<"Ride">) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const signedIn = useSession((x) => !!x.token);
  const { ride: current, finished, offline } = useRide();
  const ride = current?.routeId === params.routeId ? current : null;
  const route = useRoute(params.routeId);
  const stops = useRouteStops(params.routeId);

  // The thank-you page belongs to this visit only
  useEffect(() => () => useRide.setState({ finished: null }), []);

  if (!route.data || !stops.data) {
    const error = route.error ?? stops.error;
    return <View style={{ paddingTop: insets.top + TOUCH }}>{error ? <ErrorState message={messageOf(error)} onRetry={() => { void route.refetch(); void stops.refetch(); }} /> : <Screen><SkeletonRows /></Screen>}</View>;
  }
  const { color, routeNumber, destination } = route.data;
  const done = !ride && finished?.routeId === params.routeId ? finished : null;
  const level = ride?.visible && !offline ? "LIVE" : "SCHEDULED";
  const until = stops.data.find((x) => x.stopId === ride?.untilStopId)?.name;

  return (
    <View style={s.screen}>
      <CertaintyPanel color={color} confidence={level} style={[s.panel, (ride || done) && s.fill, { paddingTop: insets.top + space.s }]}>
        <View style={s.top}>
          <RouteBadge number={routeNumber} color={color} inverted />
          <Txt variant="small" tone="onRouteMuted" numberOfLines={1} style={s.fill}>towards {destination}</Txt>
        </View>
        {ride ? (
          <View style={s.middle}>
            <Txt variant="number" tone="onRoute" accessibilityRole="header">{ride.visible && !offline ? "Others can see your bus" : "Getting ready"}</Txt>
            <Txt tone="onRoute" accessibilityLiveRegion="polite">{rideSentence(ride, offline)}</Txt>
            {ride.simulated ? <SimulatedTag onRoute /> : null}
            <MiniLine
              stops={stops.data}
              vehicle={ride.metres === null ? null : { metres: ride.metres, reachMetres: ride.metres, confidence: "LIVE", secondsSinceSeen: 0, lateMinutes: 0, simulated: ride.simulated }}
              myStopId={ride.untilStopId}
              color={certaintyColor(color, level)}
              stepMs={ride.simulated ? 2000 : 5000}
            />
            <Txt variant="label" tone="onRoute">Stops by itself at {until}</Txt>
          </View>
        ) : done ? (
          <View style={s.middle}>
            <Txt variant="number" tone="onRoute" accessibilityRole="header">{endText[done.endReason ?? "STOPPED"].title}</Txt>
            <Txt tone="onRoute">{endText[done.endReason ?? "STOPPED"].text}</Txt>
            {done.visible ? <Txt variant="heading" tone="onRoute">Thank you. People waiting could see their bus because of you.</Txt> : null}
          </View>
        ) : (
          <Txt variant="number" tone="onRoute" accessibilityRole="header">Show others this bus</Txt>
        )}
      </CertaintyPanel>

      {ride ? (
        <View style={[s.footer, { paddingBottom: insets.bottom + space.l }]}>
          <Button label="Stop sharing" icon="stop-circle-outline" onPress={stopSharing} />
          <Button kind="secondary" label="Back to the app" onPress={navigation.goBack} />
        </View>
      ) : done ? (
        <View style={[s.footer, { paddingBottom: insets.bottom + space.l }]}>
          <Button label="Done" onPress={navigation.goBack} />
        </View>
      ) : !signedIn ? (
        <Screen>
          <Txt>Sharing needs an account, so that made-up buses can be traced and stopped. Your name is never shown to anyone.</Txt>
          <Button label="Sign in" onPress={() => navigation.navigate("SignIn", { reason: "Sign in to show others the bus you are on." })} />
          <Button kind="secondary" label="Create an account" onPress={() => navigation.navigate("SignUp")} />
        </Screen>
      ) : (
        <RideSetup route={route.data} stops={stops.data} />
      )}
    </View>
  );
}

const useStyles = createStyles(() => ({
  screen: { flex: 1 },
  fill: { flex: 1 },
  panel: { paddingHorizontal: space.screen, paddingBottom: space.l, gap: space.m, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  top: { flexDirection: "row", alignItems: "center", gap: space.m, paddingLeft: TOUCH, minHeight: TOUCH },
  middle: { flex: 1, justifyContent: "center", gap: space.l },
  footer: { padding: space.screen, gap: space.s },
}));
