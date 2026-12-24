import { useNavigation } from "@react-navigation/native";

import { Button } from "../components/common/Button";
import { Loading } from "../components/common/Loading";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { EmptyState, OfflineBanner } from "../components/common/States";
import { MyRow } from "../components/registration/MyRow";
import { useMyRegistrations } from "../hooks/queries";
import type { Registration } from "../models/registration";
import { isOver } from "../utils/words";

/** Upcoming first, soonest on top. What is over or cancelled comes after, latest on top. */
export function MineScreen() {
  const navigation = useNavigation();
  const query = useMyRegistrations();
  if (!query.data) return <Loading query={query} />;
  const upcoming = query.data.filter((r) => r.status !== "CANCELLED" && !isOver(r.event));
  const past = query.data.filter((r) => !upcoming.includes(r)).reverse();
  const row = (r: Registration) => <MyRow key={r.id} registration={r} onPress={() => navigation.navigate("EventDetails", { id: r.event.id })} />;
  return (
    <Screen bottomInset={false} onRefresh={query.refetch}>
      {query.error ? <OfflineBanner /> : null}
      {upcoming.length === 0 ? (
        <EmptyState icon="hexagon-outline" title="No seat taken yet" text="Events you register for appear here, with your reference.">
          <Button label="Find an event" onPress={() => navigation.navigate("Tabs", { screen: "Explore" })} />
        </EmptyState>
      ) : (
        <Section title="Coming up">{upcoming.map(row)}</Section>
      )}
      {past.length > 0 ? <Section title="Past and cancelled">{past.map(row)}</Section> : null}
    </Screen>
  );
}
