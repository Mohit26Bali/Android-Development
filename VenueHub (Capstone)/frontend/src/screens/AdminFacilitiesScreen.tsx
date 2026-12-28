/**
 * AdminFacilitiesScreen.tsx: the administrator's Facilities tab: every facility, with a way to add or change one.
 *
 * Layer:   screen
 * Uses:    hooks/useAdminFacilities, components (FacilityRow, EmptyState, RowSkeleton, Button, TextLink, ScreenFrame),
 *          expo-router (to the edit screens)
 * Used by: app/(app)/(tabs)/manage.tsx, the route "/manage"
 * Why:     this is where prices, the longest booking, opening hours and the on/off switch are managed. Tapping a facility
 *          opens its form; "Add a facility" opens a blank one. Booking purposes (what a booking can be for) are managed
 *          from here too, through the link under the title.
 */
import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";

import { FacilityRow } from "@/components/admin/FacilityRow";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { ScreenFrame } from "@/components/common/ScreenFrame";
import { TextLink } from "@/components/common/TextLink";
import { RowSkeleton } from "@/components/common/RowSkeleton";
import { FacilityFilters } from "@/components/facility/FacilityFilters";
import { useAdminFacilities } from "@/hooks/useAdminFacilities";
import { colors, space, type } from "@/theme";
import { filterBy, SortKey, TypeFilter } from "@/utils/facilities";

export function AdminFacilitiesScreen() {
  const router = useRouter();
  const list = useAdminFacilities();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [sort, setSort] = useState<SortKey>("recommended");
  const shown = filterBy(list.facilities, (f) => f, search, typeFilter, sort);

  function renderEmpty() {
    if (list.loading) return <RowSkeleton />;
    if (list.error) return <EmptyState illustration="offline" title="We could not load the facilities" message={list.error} actionLabel="Try again" onAction={list.reload} />;
    if (list.facilities.length > 0) return <EmptyState illustration="search" title="Nothing matches" message="Try a different word, or choose All." actionLabel="Clear search" onAction={() => { setSearch(""); setTypeFilter("ALL"); }} />;
    return <EmptyState illustration="facilities" title="No facilities yet" message="Add the first court, room or hall members can book." />;
  }

  return (
    <ScreenFrame>
      <FlatList
        data={list.loading ? [] : shown}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={styles.gap} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Facilities</Text>
            <Button label="Add a facility" onPress={() => router.push({ pathname: "/admin/facility/[id]", params: { id: "new" } })} />
            <FacilityFilters search={search} type={typeFilter} sort={sort} onSearch={setSearch} onType={setTypeFilter} onSort={setSort} adminOrder />
            <TextLink label="Booking purposes" onPress={() => router.push("/admin/purposes")} />
          </View>
        }
        ListEmptyComponent={renderEmpty()}
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} colors={[colors.primary]} tintColor={colors.primary} />}
        renderItem={({ item }) => <FacilityRow facility={item} onPress={() => router.push({ pathname: "/admin/facility/[id]", params: { id: String(item.id) } })} />}
      />
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  content: { padding: space[4], paddingBottom: space[6] },
  header: { gap: space[3], marginBottom: space[3] },
  title: { ...type.display, color: colors.text, marginTop: space[3] },
  gap: { height: space[3] },
});
