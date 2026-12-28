/**
 * FacilitiesScreen.tsx: the home tab, the list of places to book (layout only).
 *
 * Layer:   screen
 * Uses:    hooks/useFacilities (the list, loading, error, refresh), useNotifications (the bell's dot), store (the name), components (FacilityCard, FacilitySkeleton,
 *          EmptyState, StatusBanner, ScreenFrame), expo-router (open a facility)
 * Used by: app/(app)/(tabs)/index.tsx, the route "/"
 * Why:     four states, each handled on purpose: loading (grey skeleton cards, so the page keeps its shape), failed
 *          (a picture, the reason and "Try again"), empty (a friendly sentence) and data (the cards). Pull down to
 *          refresh. Facilities that match the member's interests come first with a "For you" mark. Above the list: a welcome banner,
 *          search, type chips and sort chips.
 */
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

import { EmptyState } from "@/components/common/EmptyState";
import { ScreenFrame } from "@/components/common/ScreenFrame";
import { StatusBanner } from "@/components/common/StatusBanner";
import { FadeInUp } from "@/components/motion/FadeInUp";
import { WelcomeBanner } from "@/components/common/WelcomeBanner";
import { FacilityFilters } from "@/components/facility/FacilityFilters";
import { FacilityCard } from "@/components/facility/FacilityCard";
import { FacilitySkeleton } from "@/components/facility/FacilitySkeleton";
import { useFacilities } from "@/hooks/useFacilities";
import { useUnreadNotifications } from "@/hooks/useNotifications";
import { useAuth } from "@/store";
import { colors, space } from "@/theme";
import { filterFacilities, SortKey, TypeFilter } from "@/utils/facilities";

export function FacilitiesScreen() {
  const router = useRouter();
  const { data, loading, refreshing, error, reload, refresh } = useFacilities();
  const { session } = useAuth();
  const notices = useUnreadNotifications();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [sort, setSort] = useState<SortKey>("recommended");
  const all = data ?? [];
  const items = filterFacilities(all, search, typeFilter, sort);
  const refreshNotices = notices.refresh;
  useFocusEffect(useCallback(() => { void refreshNotices(); }, [refreshNotices])); // the dot is right after reading them

  // What the list shows when it has no cards: skeletons, a failure, or "nothing here".
  function renderEmpty() {
    if (loading) {
      return (
        <View style={styles.gap}>
          {[1, 2, 3].map((n) => (
            <FacilitySkeleton key={n} />
          ))}
        </View>
      );
    }
    if (error) return <EmptyState illustration="offline" title="We could not load the facilities" message={error} actionLabel="Try again" onAction={reload} />;
    if (all.length > 0) return <EmptyState illustration="search" title="Nothing matches" message="Try a different word, or choose All." actionLabel="Clear search" onAction={() => { setSearch(""); setTypeFilter("ALL"); }} />;
    return <EmptyState illustration="facilities" title="No facilities yet" message="Nothing is open for booking right now. Please check back soon." />;
  }

  return (
    <ScreenFrame>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.facility.id)}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <WelcomeBanner name={session?.name ?? ""} hour={new Date().getHours()} unread={notices.unread} onBell={() => router.push("/notifications")} />
            <FacilityFilters search={search} type={typeFilter} sort={sort} onSearch={setSearch} onType={setTypeFilter} onSort={setSort} />
            {/* A failed pull-to-refresh keeps the old cards and says so. */}
            {error && items.length > 0 ? <StatusBanner tone="danger" message={error} actionLabel="Try again" onAction={refresh} /> : null}
          </View>
        }
        ListEmptyComponent={renderEmpty()}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} tintColor={colors.primary} />}
        renderItem={({ item, index }) => (
          <FadeInUp delay={Math.min(index, 5) * 70}>
          <FacilityCard
            facility={item.facility}
            suggested={item.suggested}
            rating={item.rating}
            onPress={() => router.push({ pathname: "/facility/[id]", params: { id: String(item.facility.id) } })}
          />
          </FadeInUp>
        )}
      />
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  content: { padding: space[4], paddingBottom: space[6] },
  header: { gap: space[3], marginBottom: space[4] },
  separator: { height: space[4] },
  gap: { gap: space[4] },
});
