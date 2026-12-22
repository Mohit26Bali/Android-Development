import { useCallback, useMemo, useState } from "react";

import { ScrollView, StyleSheet, View } from "react-native";

import AnalyticsHeader from "../components/AnalyticsHeader";
import ChartCard from "../components/ChartCard";
import DonutChart from "../components/DonutChart";
import LegendList from "../components/LegendList";
import PeriodSelector from "../components/PeriodSelector";
import StatTile from "../components/StatTile";
import TrendChart from "../components/TrendChart";
import { useAnalyticsData } from "../hooks/useAnalyticsData";
import {
  getCategorySpending,
  getCustomerOrderTrend,
  getMonthlySpending,
} from "../services/analyticsService";
import type { AnalyticsPeriod } from "../types/analytics";
import { categoryColors, sliceColor } from "../utils/chartColors";
import { periodSubtitle, trendToBars } from "../utils/chartData";
import {
  formatOrders,
  formatPercent,
  formatRupees,
  formatShortRupees,
} from "../utils/chartFormat";
import { useTheme, type Theme } from "../../../theme";

// The customer's analytics: three charts about their OWN orders.
//   1. Spending by category   (donut)
//   2. Order value over time  (bars, with Daily / Weekly / Monthly)
//   3. Monthly spending       (donut)
export default function CustomerAnalyticsScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const [period, setPeriod] = useState<AnalyticsPeriod>("DAILY");

  // Each chart loads on its own, so one failing does not hide the others
  const category = useAnalyticsData(getCategorySpending);
  const monthly = useAnalyticsData(getMonthlySpending);

  // A new loader each time the period changes, so the hook reloads
  const loadTrend = useCallback(() => getCustomerOrderTrend(period), [period]);
  const trend = useAnalyticsData(loadTrend);

  // ---- 1. category donut ----
  const categorySlices = category.data?.slices ?? [];
  const categoryPalette = categoryColors(
    categorySlices.map((slice) => slice.category),
  );
  const categoryDonut = categorySlices.map((slice, index) => ({
    label: slice.category,
    value: slice.amount,
    color: categoryPalette[index],
  }));
  const categoryLegend = categorySlices.map((slice, index) => ({
    label: slice.category,
    color: categoryPalette[index],
    value: formatRupees(slice.amount),
    detail: `${formatOrders(slice.orders)} · ${formatPercent(slice.percent)}`,
  }));

  // ---- 2. order value bars ----
  const bars = useMemo(
    () => (trend.data ? trendToBars(trend.data, "money") : []),
    [trend.data],
  );

  // ---- 3. monthly donut: only months that have orders ----
  const monthsWithOrders = (monthly.data?.months ?? []).filter(
    (month) => month.total > 0,
  );
  const monthDonut = monthsWithOrders.map((month, index) => ({
    label: month.label,
    value: month.total,
    color: sliceColor(index),
  }));
  const monthLegend = monthsWithOrders.map((month, index) => ({
    label: month.label,
    color: sliceColor(index),
    value: formatRupees(month.total),
    detail: formatOrders(month.orders),
  }));

  // ---- the headline numbers (last 12 months) ----
  const totalSpent = monthly.data?.total ?? 0;
  const totalOrders = (monthly.data?.months ?? []).reduce(
    (sum, month) => sum + month.orders,
    0,
  );
  const average = totalOrders > 0 ? totalSpent / totalOrders : 0;

  return (
    <View style={styles.container}>
      <AnalyticsHeader title="My Analytics" />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.tiles}>
          <StatTile
            label="Spent (12 months)"
            value={formatRupees(totalSpent)}
          />
          <StatTile label="Orders" value={String(totalOrders)} />
          <StatTile label="Average order" value={formatRupees(average)} />
        </View>

        <ChartCard
          title="Spending by category"
          subtitle="Last 12 months. Tap a slice for details."
          loading={category.loading}
          error={category.error}
          empty={categorySlices.length === 0}
          emptyMessage="You have no orders in the last 12 months."
          onRetry={category.reload}
        >
          <DonutChart slices={categoryDonut} centerLabel="Total spent" />
          <LegendList items={categoryLegend} />
        </ChartCard>

        <ChartCard
          title="Order value"
          subtitle={periodSubtitle(period)}
          controls={<PeriodSelector value={period} onChange={setPeriod} />}
          loading={trend.loading}
          error={trend.error}
          empty={!trend.data || trend.data.totalOrders === 0}
          emptyMessage="No orders in this time range."
          onRetry={trend.reload}
        >
          <TrendChart key={period} bars={bars} formatAxis={formatShortRupees} />
        </ChartCard>

        <ChartCard
          title="Monthly spending"
          subtitle="Last 12 months. Tap a slice for details."
          loading={monthly.loading}
          error={monthly.error}
          empty={monthDonut.length === 0}
          emptyMessage="You have no orders in the last 12 months."
          onRetry={monthly.reload}
        >
          <DonutChart slices={monthDonut} centerLabel="Total spent" />
          <LegendList items={monthLegend} />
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
