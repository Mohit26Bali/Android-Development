import { useCallback, useMemo, useState } from "react";

import { ScrollView, StyleSheet, View } from "react-native";

import AnalyticsHeader from "../components/AnalyticsHeader";
import ChartCard from "../components/ChartCard";
import PeriodSelector from "../components/PeriodSelector";
import StatTile from "../components/StatTile";
import TrendChart, { type TrendBar } from "../components/TrendChart";
import { useAnalyticsData } from "../hooks/useAnalyticsData";
import {
  getAdminOrderStats,
  getAdminRevenue,
} from "../services/analyticsService";
import type { AnalyticsPeriod } from "../types/analytics";
import { ACCENT, PRIMARY } from "../utils/chartColors";
import { periodSubtitle, trendToBars } from "../utils/chartData";
import {
  formatOrders,
  formatRupees,
  formatShortRupees,
  shortMonth,
} from "../utils/chartFormat";
import { useTheme, type Theme } from "../../../theme";

// The admin's analytics: numbers for ALL customers together.
//   1. Order statistics: how many orders, per day / week / month (bars)
//   2. Revenue: the combined order value of every customer, month by month (bars)
export default function AdminAnalyticsScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const [period, setPeriod] = useState<AnalyticsPeriod>("DAILY");

  // Each chart loads on its own, so one failing does not hide the other
  const loadStats = useCallback(() => getAdminOrderStats(period), [period]);
  const stats = useAnalyticsData(loadStats);
  const revenue = useAnalyticsData(getAdminRevenue);

  // ---- 1. number of orders ----
  const statBars = useMemo(
    () => (stats.data ? trendToBars(stats.data, "count") : []),
    [stats.data],
  );

  // ---- 2. revenue per month ----
  const revenueBars: TrendBar[] = useMemo(
    () =>
      (revenue.data?.months ?? []).map((month) => ({
        label: month.label,
        axisLabel: shortMonth(month.label),
        value: month.total,
        caption: `${formatRupees(month.total)} · ${formatOrders(month.orders)}`,
      })),
    [revenue.data],
  );

  // ---- the headline numbers (last 12 months) ----
  const totalRevenue = revenue.data?.totalRevenue ?? 0;
  const totalOrders = revenue.data?.totalOrders ?? 0;
  const average = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  return (
    <View style={styles.container}>
      <AnalyticsHeader title="Admin Analytics" />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.tiles}>
          <StatTile
            label="Revenue (12 months)"
            value={formatRupees(totalRevenue)}
          />
          <StatTile label="Orders" value={String(totalOrders)} />
          <StatTile label="Average order" value={formatRupees(average)} />
        </View>

        <ChartCard
          title="Order statistics"
          subtitle={`${periodSubtitle(period)}. Cancelled orders are not counted.`}
          controls={<PeriodSelector value={period} onChange={setPeriod} />}
          loading={stats.loading}
          error={stats.error}
          empty={!stats.data || stats.data.totalOrders === 0}
          emptyMessage="No orders in this time range."
          onRetry={stats.reload}
        >
          <TrendChart
            key={period}
            bars={statBars}
            color={ACCENT}
            formatAxis={(value) => String(Math.round(value))}
          />
        </ChartCard>

        <ChartCard
          title="Revenue"
          subtitle="Combined order value of all customers, last 12 months"
          loading={revenue.loading}
          error={revenue.error}
          empty={!revenue.data || revenue.data.totalOrders === 0}
          emptyMessage="No orders in the last 12 months."
          onRetry={revenue.reload}
        >
          <TrendChart
            bars={revenueBars}
            color={PRIMARY}
            formatAxis={formatShortRupees}
          />
        </ChartCard>
      </ScrollView>
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: t.bg,
    },
    content: {
      padding: 16,
      paddingBottom: 32,
    },
    tiles: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 16,
    },
  });
