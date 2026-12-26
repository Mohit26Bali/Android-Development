/**
 * FacilitiesScreen.tsx: the home tab, the list of places to book (layout only).
 *
 * Layer:   screen
 * Uses:    hooks/useFacilities (the list, loading, error, refresh), components (FacilityCard, FacilitySkeleton,
 *          EmptyState, StatusBanner, ScreenFrame), expo-router (open a facility)
 * Used by: app/(app)/(tabs)/index.tsx, the route "/"
 * Why:     four states, each handled on purpose: loading (grey skeleton cards, so the page keeps its shape), failed
 *          (a picture, the reason and "Try again"), empty (a friendly sentence) and data (the cards). Pull down to
 *          refresh. Facilities that match the member's interests come first with a "For you" mark.
 */
import { useRouter } from "expo-router";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";

import { EmptyState } from "@/components/common/EmptyState";
import { ScreenFrame } from "@/components/common/ScreenFrame";
import { StatusBanner } from "@/components/common/StatusBanner";
import { FacilityCard } from "@/components/facility/FacilityCard";
import { FacilitySkeleton } from "@/components/facility/FacilitySkeleton";
import { useFacilities } from "@/hooks/useFacilities";
import { colors, space, type } from "@/theme";

export function FacilitiesScreen() {
  const router = useRouter();
  const { data, loading, refreshing, error, reload, refresh } = useFacilities();
  const items = data ?? [];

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
    if (error) return <EmptyState illustration="court" title="We could not load the facilities" message={error} actionLabel="Try again" onAction={reload} />;
    return <EmptyState illustration="hall" title="No facilities yet" message="Nothing is open for booking right now. Please check back soon." />;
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
            <Text style={styles.title}>Facilities</Text>
            <Text style={styles.subtitle}>Pick a place, then a time.</Text>
            {/* A failed pull-to-refresh keeps the old cards and says so. */}
            {error && items.length > 0 ? <StatusBanner tone="danger" message={error} actionLabel="Try again" onAction={refresh} /> : null}
          </View>
        }
        ListEmptyComponent={renderEmpty()}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} tintColor={colors.primary} />}
        renderItem={({ item }) => (
          <FacilityCard
            facility={item.facility}
            suggested={item.suggested}
            onPress={() => router.push({ pathname: "/facility/[id]", params: { id: String(item.facility.id) } })}
          />
        )}
      />
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  content: { padding: space[4], paddingBottom: space[6] },
  header: { gap: space[2], marginBottom: space[4] },
  title: { ...type.display, color: colors.text, marginTop: space[3] },
  subtitle: { ...type.body, color: colors.textMuted },
  separator: { height: space[4] },
  gap: { gap: space[4] },
});
