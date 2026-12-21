import type { TrendBar } from "../components/TrendChart";
import type { AnalyticsPeriod, TrendResponse } from "../types/analytics";
import { formatOrders, formatRupees, shortMonth } from "./chartFormat";

// Turns backend answers into what the chart components draw.
// No React in here, just data in and data out.

// "Last 14 days", "Last 12 weeks" or "Last 12 months"
export function periodSubtitle(period: AnalyticsPeriod): string {
  switch (period) {
    case "DAILY":
      return "Last 14 days";
    case "WEEKLY":
      return "Last 12 weeks (weeks start on Monday)";
    case "MONTHLY":
      return "Last 12 months";
  }
}

// One bar per day / week / month.
//   "money": the bar is the order value (customer chart)
//   "count": the bar is the number of orders (admin chart)
export function trendToBars(
  trend: TrendResponse,
  kind: "money" | "count",
): TrendBar[] {
  return trend.points.map((point) => {
    const money = formatRupees(point.totalValue);
    const orders = formatOrders(point.orderCount);

    return {
      label: point.label,
      // Months are narrow, so "Dec 2026" becomes "Dec" under the bar
      axisLabel:
        trend.period === "MONTHLY" ? shortMonth(point.label) : point.label,
      value: kind === "money" ? point.totalValue : point.orderCount,
      caption:
        kind === "money" ? `${money} · ${orders}` : `${orders} · ${money}`,
    };
  });
}
