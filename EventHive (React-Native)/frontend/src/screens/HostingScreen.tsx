import { useNavigation } from "@react-navigation/native";
import { View } from "react-native";

import { Button } from "../components/common/Button";
import { Footer } from "../components/common/Footer";
import { Loading } from "../components/common/Loading";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { EmptyState, OfflineBanner } from "../components/common/States";
import { EventRow } from "../components/event/EventRow";
import { useHosting } from "../hooks/queries";
import type { EventInfo } from "../models/event";
import { isOver } from "../utils/words";

/** The organiser's own events: soonest first, then the ones that are over or called off. */
export function HostingScreen() {
  const navigation = useNavigation();
  const query = useHosting();
  if (!query.data) return <Loading query={query} />;
  const ahead = query.data.filter((e) => e.status === "OPEN" && !isOver(e)).reverse();
  const done = query.data.filter((e) => !ahead.includes(e));
  const row = (e: EventInfo) => <EventRow key={e.id} event={e} onPress={() => navigation.navigate("EventDetails", { id: e.id })} />;
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomInset={false} onRefresh={query.refetch}>
        {query.error ? <OfflineBanner /> : null}
        {ahead.length === 0 ? <EmptyState icon="bullhorn-outline" title="Nothing coming up" text="Add an event and people can take a seat at once." /> : <Section title="Coming up">{ahead.map(row)}</Section>}
        {done.length > 0 ? <Section title="Over or called off">{done.map(row)}</Section> : null}
      </Screen>
      <Footer inset={false}><Button icon="plus" label="New event" onPress={() => navigation.navigate("EventForm")} /></Footer>
    </View>
  );
}
