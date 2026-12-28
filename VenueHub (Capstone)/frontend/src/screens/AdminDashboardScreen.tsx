/**
 * AdminDashboardScreen.tsx: the administrator's first tab: today's numbers, bookings per day, the busiest hours, the top facilities.
 *
 * Layer:   screen
 * Uses:    hooks/useDashboard, components (StatTile, BarChart, RankedBars, TypeShare, ChoiceChips, EmptyState, RowSkeleton,
 *          StatusBanner, ScreenFrame), utils (money, time)
 * Used by: app/(app)/(tabs)/dashboard.tsx
 * Why:     an administrator opens the app to answer a few questions: what is on today, how much came in, which places are
 *          busy, is anything waiting for payment. The server works the numbers out (India time, confirmed bookings only);
 *          this screen only draws them. The range chips (7, 14, 30 days) change the charts and the ranking, never the
 *          "today" and "this month" tiles.
 */
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { BarChart } from "@/components/dashboard/BarChart";
import { RankedBars } from "@/components/dashboard/RankedBars";
import { StatTile } from "@/components/dashboard/StatTile";
import { TypeShare } from "@/components/dashboard/TypeShare";
import { ChoiceChips } from "@/components/common/ChoiceChips";
import { EmptyState } from "@/components/common/EmptyState";
import { RowSkeleton } from "@/components/common/RowSkeleton";
import { ScreenFrame } from "@/components/common/ScreenFrame";
import { FadeInUp } from "@/components/motion/FadeInUp";
import { useDashboard } from "@/hooks/useDashboard";
import { colors, space, type } from "@/theme";
import { formatRupees } from "@/utils/money";
import { formatHour } from "@/utils/time";

const RANGES = [{ key: 7, label: "7 days" }, { key: 14, label: "14 days" }, { key: 30, label: "30 days" }];

export function AdminDashboardScreen() {
  const d = useDashboard();
  const data = d.data;

  function body() {
    if (d.loading && !data) return <RowSkeleton count={4} />;
    if (d.error && !data) return <EmptyState illustration="offline" title="We could not load the dashboard" message={d.error} actionLabel="Try again" onAction={d.reload} />;
    if (!data) return null;
    const hours = data.bookedByHour.map((value, hour) => ({ hour, value })).filter((h) => h.hour >= 6 && h.hour <= 22);
    const busiest = Math.max(...hours.map((h) => h.value));
    const dayBars = data.daily.map((day, i) => ({ label: String(Number(day.date.slice(8))), value: day.bookings, strong: i === data.daily.length - 1 }));
    return (
      <>
        <FadeInUp style={styles.tiles}>
          <StatTile label="Bookings today" value={String(data.bookingsToday)} hint={`${data.upcomingBookings} upcoming`} />
          <StatTile label="Revenue this month" value={formatRupees(data.revenueThisMonthPaise)} tone="primary" hint="confirmed bookings" />
          <StatTile label="Utilisation" value={`${data.utilisationPercent}%`} hint="of opening hours, last 7 days" />
          <StatTile label="Waiting for payment" value={String(data.pendingPayments)} tone={data.pendingPayments > 0 ? "warning" : "default"} hint="held slots" />
        </FadeInUp>

        <Text style={styles.section}>Last {data.days} days</Text>
        <ChoiceChips options={RANGES} selected={d.days} onSelect={d.setDays} />
        <View style={styles.tiles}>
          <StatTile label="Revenue" value={formatRupees(data.revenueWindowPaise)} />
          <StatTile label="Active members" value={String(data.activeMembers)} hint={`${data.cancelledInWindow} cancelled`} />
        </View>

        <Text style={styles.section}>Bookings per day</Text>
        <BarChart bars={dayBars} labelEvery={data.days > 14 ? 3 : 1} summary={`Bookings per day for the last ${data.days} days. Today ${data.bookingsToday}.`} />

        <Text style={styles.section}>Busiest hours</Text>
        <BarChart
          bars={hours.map((h) => ({ label: String(h.hour), value: h.value, strong: h.value === busiest }))}
          labelEvery={2}
          height={130}
          summary={`Booked hours by hour of the day. The busiest hour is ${formatHour(hours.find((h) => h.value === busiest)?.hour ?? 0)}.`}
        />

        <Text style={styles.section}>Top facilities</Text>
        {data.topFacilities.length === 0 ? (
          <Text style={styles.none}>No bookings in this period.</Text>
        ) : (
          <RankedBars items={data.topFacilities.map((f) => ({ key: String(f.facilityId), title: f.name, detail: `${f.bookings} bookings · ${formatRupees(f.revenuePaise)}`, value: f.bookings }))} />
        )}

        <Text style={styles.section}>Courts, halls and rooms</Text>
        <TypeShare shares={data.byType} />
      </>
    );
  }

  return (
    <ScreenFrame>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={d.refreshing} onRefresh={d.refresh} colors={[colors.primary]} tintColor={colors.primary} />}>
        <Text style={styles.title}>Dashboard</Text>
        {body()}
      </ScrollView>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  content: { padding: space[4], paddingBottom: space[6], gap: space[3] },
  title: { ...type.display, color: colors.text, marginTop: space[3] },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: space[3] },
  section: { ...type.heading, color: colors.text, marginTop: space[3] },
  none: { ...type.body, color: colors.textMuted },
});
