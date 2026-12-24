import { ScrollView, View } from "react-native";

import { Comb } from "../components/comb/Comb";
import { Button } from "../components/common/Button";
import { Fact } from "../components/common/Fact";
import { Footer } from "../components/common/Footer";
import { Loading } from "../components/common/Loading";
import { OfflineBanner } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { CategoryLine } from "../components/event/CategoryLine";
import { Panel } from "../components/event/Panel";
import { HostActions } from "../components/hosting/HostActions";
import { ClashNote } from "../components/registration/ClashNote";
import { MySeat } from "../components/registration/MySeat";
import { useEvent } from "../hooks/queries";
import type { ScreenProps } from "../navigation/types";
import { space, TOUCH } from "../theme/tokens";
import { when } from "../utils/date";
import { seatsText } from "../utils/words";

export function EventDetailsScreen({ navigation, route }: ScreenProps<"EventDetails">) {
  const query = useEvent(route.params.id);
  const e = query.data;
  if (!e) return <View style={{ flex: 1 }}><Panel headerRoom={TOUCH}>{null}</Panel><Loading query={query} /></View>;
  const off = e.status === "CANCELLED";
  const canJoin = e.registrationOpen && !e.mine && !e.hosting;
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingBottom: space.xl }}>
        <Panel headerRoom={TOUCH}>
          <View style={{ gap: space.xs }}>
            <CategoryLine category={e.category} tone="onPanelMuted" />
            <Txt variant="number" tone="onPanel" accessibilityRole="header">{e.title}</Txt>
            <Txt variant="strong" tone="onPanel">{when(e)}</Txt>
          </View>
          {off ? null : <Comb event={e} />}
          <Txt variant="title" tone="onPanel">{off ? "The organiser called this off" : seatsText(e)}</Txt>
        </Panel>
        <View style={{ padding: space.screen, gap: space.xl }}>
          {query.error ? <OfflineBanner /> : null}
          <MySeat event={e} />
          {canJoin ? <ClashNote event={e} /> : null}
          {e.hosting ? <HostActions event={e} /> : null}
          {e.description ? <Txt selectable>{e.description}</Txt> : null}
          <View>
            <Fact icon="map-marker-outline" text={e.venue} />
            <Fact icon="account-outline" text={`Run by ${e.hosting ? "you" : e.organiser}`} />
            <Fact icon="seat-outline" text={e.capacity === 1 ? "1 seat in all" : `${e.capacity} seats in all`} />
          </View>
        </View>
      </ScrollView>
      {canJoin ? (
        <Footer>
          <Button label={e.seatsLeft > 0 ? "Register" : "Join the waiting list"} onPress={() => navigation.navigate("Register", { event: e })} />
        </Footer>
      ) : null}
    </View>
  );
}
