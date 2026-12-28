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
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";

import { FacilityRow } from "@/components/admin/FacilityRow";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { ScreenFrame } from "@/components/common/ScreenFrame";
import { TextLink } from "@/components/common/TextLink";
import { RowSkeleton } from "@/components/common/RowSkeleton";
import { useAdminFacilities } from "@/hooks/useAdminFacilities";
import { colors, space, type } from "@/theme";

export function AdminFacilitiesScreen() {
  const router = useRouter();
  const list = useAdminFacilities();

  function renderEmpty() {
    if (list.loading) return <RowSkeleton />;
    if (list.error) return <EmptyState illustration="offline" title="We could not load the facilities" message={list.error} actionLabel="Try again" onAction={list.reload} />;
    return <EmptyState illustration="facilities" title="No facilities yet" message="Add the first court, room or hall members can book." />;
  }

  return (
    <ScreenFrame>
      <FlatList
        data={list.loading ? [] : list.facilities}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={styles.gap} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Facilities</Text>
            <Button label="Add a facility" onPress={() => router.push({ pathname: "/admin/facility/[id]", params: { id: "new" } })} />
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
