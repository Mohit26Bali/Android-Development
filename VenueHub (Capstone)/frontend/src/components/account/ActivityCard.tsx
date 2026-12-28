/**
 * ActivityCard.tsx: "Your activity": a member's bookings, hours, money spent and favourite facility.
 *
 * Layer:   component
 * Uses:    StatTile, models/analytics, theme, utils/money
 * Used by: AccountScreen (for members)
 * Why:     a small reward for using the app. It is hidden when there is nothing to show (loading, an administrator who has no bookings of their own, and when the person has not booked anything yet), so an empty card never sits on the screen. The screen loads the numbers.
 */
import { StyleSheet, Text, View } from "react-native";

import { StatTile } from "@/components/dashboard/StatTile";
import { Activity } from "@/models/analytics";
import { colors, space, type } from "@/theme";
import { formatRupees } from "@/utils/money";

export function ActivityCard({ activity }: { activity: Activity | null }) {
  if (!activity || activity.bookings === 0) return null;
  return (
    <View style={styles.box}>
      <Text style={styles.title}>Your activity</Text>
      <View style={styles.tiles}>
        <StatTile label="Bookings" value={String(activity.bookings)} hint={`${activity.upcoming} coming up`} />
        <StatTile label="Hours booked" value={String(activity.hours)} />
        <StatTile label="Spent" value={formatRupees(activity.spentPaise)} tone="primary" />
        <StatTile label="Favourite" value={activity.favouriteFacility ?? "–"} hint={`${activity.favouriteCount} bookings`} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space[3] },
  title: { ...type.heading, color: colors.text },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: space[3] },
});
