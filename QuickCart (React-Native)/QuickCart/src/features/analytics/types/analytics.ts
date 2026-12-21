// The shapes of the analytics answers from the backend (/api/analytics/...).
// They match AnalyticsResponses.java field for field. Money is in rupees.
// Cancelled orders are never counted, and empty days / weeks / months come
// back with zeros, so a chart never has gaps.

// Which time step a chart uses. Daily = last 14 days, Weekly = last 12 weeks,
// Monthly = last 12 months.
export type AnalyticsPeriod = "DAILY" | "WEEKLY" | "MONTHLY";

// One bar of a time chart: one day, one week or one month
export type TimePoint = {
  label: string; // text under the bar, e.g. "19 Dec" or "Dec 2026"
  start: string; // first day of the bar, "2026-12-19"
  orderCount: number;
  totalValue: number;
};

// A time chart. Used for the customer's order value chart and for the
// admin's number-of-orders chart: the same shape, so one chart draws both.
export type TrendResponse = {
  period: AnalyticsPeriod;
  points: TimePoint[]; // oldest first
  totalOrders: number;
  totalValue: number;
};

// Customer: one slice of the category pie
export type CategorySlice = {
  category: string; // "Smartphone", or "Deleted product"
  amount: number;
  orders: number;
  percent: number; // share of the total, e.g. 90.1
};

export type CategorySpendingResponse = {
  slices: CategorySlice[]; // biggest first
  total: number;
};

// One month: used by the customer's monthly pie and the admin's revenue chart
export type MonthTotal = {
  month: string; // "2026-12"
  label: string; // "Dec 2026"
  total: number;
  orders: number;
};

export type MonthlySpendingResponse = {
  months: MonthTotal[]; // oldest first
  total: number;
};

export type RevenueResponse = {
  months: MonthTotal[]; // oldest first
  totalRevenue: number;
  totalOrders: number;
};
