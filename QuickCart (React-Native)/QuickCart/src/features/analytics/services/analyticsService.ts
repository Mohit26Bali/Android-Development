import {
  API_BASE_URL,
  readError,
  SessionExpiredError,
} from "../../../services/api";
import { getToken } from "../../../services/tokenService";

import type {
  AnalyticsPeriod,
  CategorySpendingResponse,
  MonthlySpendingResponse,
  RevenueResponse,
  TrendResponse,
} from "../types/analytics";

// Sends one GET request to the analytics endpoints with the user's token,
// and turns the usual problems into clear errors (same rules as orderService):
//  - no login, or an expired one: SessionExpiredError, so the screen can go to Login
//  - the server being down: a plain message
//  - anything the backend refuses: the backend's own words
// `path` is what comes after /api/analytics, e.g. "/customer/order-trend".
async function analyticsRequest<T>(path: string): Promise<T> {
  const token = await getToken();

  if (!token) {
    throw new SessionExpiredError("Please log in again");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/analytics${path}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });
  } catch {
    throw new Error(
      "Cannot reach the QuickCart server. Is the backend running?",
    );
  }

  // The token has expired or is not valid any more
  if (response.status === 401) {
    throw new SessionExpiredError(
      "Your session has ended. Please log in again",
    );
  }

  // A customer calling an admin chart (or the other way round)
  if (response.status === 403) {
    throw new Error("You do not have access to these analytics.");
  }

  if (!response.ok) {
    throw new Error(
      await readError(
        response,
        `Analytics request failed (HTTP ${response.status})`,
      ),
    );
  }

  return (await response.json()) as T;
}

// ---------------- Customer (only a customer's own orders) ----------------

// Money spent per product category: the category donut
export function getCategorySpending(): Promise<CategorySpendingResponse> {
  return analyticsRequest("/customer/category-spending");
}

// Order value per day / week / month
export function getCustomerOrderTrend(
  period: AnalyticsPeriod,
): Promise<TrendResponse> {
  return analyticsRequest(`/customer/order-trend?period=${period}`);
}

// Spending for each of the last 12 months: the monthly pie
export function getMonthlySpending(): Promise<MonthlySpendingResponse> {
  return analyticsRequest("/customer/monthly-spending");
}

// ---------------- Admin (all customers together) ----------------

// Number of orders per day / week / month
export function getAdminOrderStats(
  period: AnalyticsPeriod,
): Promise<TrendResponse> {
  return analyticsRequest(`/admin/order-stats?period=${period}`);
}

// Combined order value of all customers for each of the last 12 months
export function getAdminRevenue(): Promise<RevenueResponse> {
  return analyticsRequest("/admin/revenue");
}
