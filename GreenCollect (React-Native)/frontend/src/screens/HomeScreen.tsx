import { useNavigation } from "@react-navigation/native";
import { View } from "react-native";

import { PickupScale } from "../components/bale/PickupScale";
import { Button } from "../components/common/Button";
import { Footer } from "../components/common/Footer";
import { Press } from "../components/common/Press";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { ErrorState, OfflineBanner, Skeleton, SkeletonRows } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { LiveCard } from "../components/live/LiveCard";
import { MaterialTile } from "../components/material/MaterialTile";
import { Counts } from "../components/pickup/Counts";
import { PickupRow } from "../components/pickup/PickupRow";
import { whenText } from "../components/pickup/status";
import { useCategories, usePickups, useSummary } from "../hooks/queries";
import type { Pickup } from "../models/pickup";
import { messageOf } from "../services/ApiError";
import { useRole } from "../state/sessionStore";
import { space } from "../theme/tokens";
import { dateOfPickup } from "../utils/amount";

const open = (p: Pickup) => p.status === "REQUESTED" || p.status === "SCHEDULED";

/** What is coming next, or what you could give away. */
export function HomeScreen() {
  const navigation = useNavigation();
  const guest = useRole() === "GUEST";
  const pickups = usePickups();
  const summary = useSummary();
  const categories = useCategories();
  const refresh = () => Promise.all([pickups.refetch(), summary.refetch(), categories.refetch()]);

  const next = pickups.data?.filter(open).sort((a, b) => dateOfPickup(a).localeCompare(dateOfPickup(b)))[0];
  const others = pickups.data?.filter((p) => p !== next).slice(0, 3) ?? [];

  if (!pickups.data && pickups.error) return <ErrorState message={messageOf(pickups.error)} onRetry={() => void refresh()} />;
  return (
    <View style={{ flex: 1 }}>
      <Screen onRefresh={refresh} bottomInset={false}>
        {summary.error ? <OfflineBanner /> : null}
        {!pickups.data ? (
          <Skeleton height={300} />
        ) : next ? (
          <Press onPress={() => navigation.navigate("PickupDetails", { id: next.id, reference: next.details?.reference })} accessibilityLabel={`Next pickup. ${whenText(next)}. Open it`} style={{ gap: space.l }}>
            <View>
              <Txt variant="number">{whenText(next)}</Txt>
              <Txt tone="muted">{next.status === "SCHEDULED" ? `Put it outside in the morning. ${next.details?.collectorName ?? "The collector"} takes it.` : "The collector still has to confirm this."}</Txt>
            </View>
            <LiveCard pickup={next} />
            <PickupScale pickup={next} height={170} />
          </Press>
        ) : (
          <View style={{ gap: space.l }}>
            <View>
              <Txt variant="number">What do you have?</Txt>
              <Txt tone="muted">Tap a material to start a pickup.</Txt>
            </View>
            {categories.data ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.s }}>
                {categories.data.map((c) => <MaterialTile key={c.id} category={c} amount={0} onAdd={() => navigation.navigate("Book", { categoryId: c.id })} />)}
              </View>
            ) : categories.error ? (
              <ErrorState message={messageOf(categories.error)} onRetry={() => void refresh()} />
            ) : (
              <SkeletonRows count={3} />
            )}
          </View>
        )}
        {summary.data ? (
          <View style={{ gap: space.s }}>
            <Txt variant="heading" accessibilityRole="header">{guest ? "All pickups in the app" : "Your pickups"}</Txt>
            <Counts summary={summary.data} open={!guest} />
          </View>
        ) : null}
        {others.length > 0 ? (
          <Section title="Recent">
            {others.map((p) => <PickupRow key={p.id} pickup={p} />)}
          </Section>
        ) : null}
      </Screen>
      <Footer inset={false}>
        <Button icon="plus" label="Book a pickup" onPress={() => navigation.navigate("Book")} />
      </Footer>
    </View>
  );
}
