import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { useEffect, useState } from "react";
import { FlatList, RefreshControl, ScrollView, View } from "react-native";

import { Button } from "../components/common/Button";
import { Chip } from "../components/common/Chip";
import { EmptyState, ErrorState, OfflineBanner, SkeletonRows } from "../components/common/States";
import { PickupRow } from "../components/pickup/PickupRow";
import { statusWord } from "../components/pickup/status";
import { usePickups } from "../hooks/queries";
import { usePullToRefresh } from "../hooks/usePullToRefresh";
import type { Status } from "../models/pickup";
import type { TabParams } from "../navigation/types";
import { messageOf } from "../services/ApiError";
import { useRole } from "../state/sessionStore";
import { space } from "../theme/tokens";

const statuses: Status[] = ["REQUESTED", "SCHEDULED", "COLLECTED", "CANCELLED"];

const nothing = {
  GUEST: "Pickups you book on this phone appear here.",
  RESIDENT: "Your pickups appear here once you book one.",
  COLLECTOR: "New requests appear here.",
  MANAGER: "Pickups of your society appear here.",
};

/** Every pickup this person may see, by status. */
export function PickupsScreen({ route, navigation }: BottomTabScreenProps<TabParams, "Pickups">) {
  const role = useRole();
  const [status, setStatus] = useState<Status | null>(route.params?.status ?? (role === "COLLECTOR" ? "REQUESTED" : null));
  const { data, error, refetch } = usePickups();
  const pull = usePullToRefresh(refetch);

  // Opened from a count on Home
  const asked = route.params?.status;
  useEffect(() => {
    if (asked) {
      setStatus(asked);
      navigation.setParams({ status: undefined });
    }
  }, [asked, navigation]);

  const shown = data?.filter((p) => status === null || p.status === status);
  return (
    <View style={{ flex: 1 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: space.screen, paddingVertical: space.s, gap: space.s }}>
        <Chip label="All" selected={status === null} onPress={() => setStatus(null)} />
        {statuses.map((x) => <Chip key={x} label={statusWord[x]} selected={status === x} onPress={() => setStatus(x)} />)}
      </ScrollView>
      {!shown ? (
        error ? <ErrorState message={messageOf(error)} onRetry={() => void refetch()} /> : <View style={{ paddingHorizontal: space.screen }}><SkeletonRows /></View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(p) => String(p.id)}
          renderItem={({ item }) => <PickupRow pickup={item} showWho={role === "COLLECTOR" || role === "MANAGER"} />}
          contentContainerStyle={{ paddingHorizontal: space.screen, paddingBottom: space.xl }}
          refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.refresh} />}
          ListHeaderComponent={error ? <OfflineBanner /> : undefined}
          ListEmptyComponent={<EmptyState icon="package-variant" title={status ? `Nothing ${statusWord[status].toLowerCase()}` : "No pickups yet"} text={nothing[role]} />}
          ListFooterComponent={role === "GUEST" ? <View style={{ paddingTop: space.xl }}><Button kind="secondary" icon="tag-outline" label="Find a booking by reference" onPress={() => navigation.getParent()?.navigate("FindBooking")} /></View> : undefined}
        />
      )}
    </View>
  );
}
