import { API_BASE_URL, readError, SessionExpiredError } from "./api";
import { getToken } from "./tokenService";

import type {
  OrderResponse,
  OrderStatus,
  PlaceOrderResponse,
} from "../types/order";

// Sends one request to the backend with the user's token, and turns the usual
// problems into clear errors:
//  - no login, or an expired one: SessionExpiredError, so the screen can go to Login
//  - the server being down: a plain message
//  - anything the backend refuses: the backend's own words (for example
//    "Insufficient stock for Smart Watch. Available: 2, Requested: 3")
// `path` is what comes after /api, e.g. "/orders" or "/admin/orders".
async function orderRequest<T>(
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH",
  body?: object,
): Promise<T> {
  const token = await getToken();

  if (!token) {
    throw new SessionExpiredError("Please log in again");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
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

  if (!response.ok) {
    throw new Error(
      await readError(
        response,
        `Order request failed (HTTP ${response.status})`,
      ),
    );
  }

  return (await response.json()) as T;
}

// CUSTOMER: POST /api/orders. Turns the cart into an order for the chosen
// delivery address. The backend checks the stock, takes the units off the shelf,
// saves a COPY of the address in the order and empties the cart, in one step.
export async function placeOrder(
  addressId: number,
): Promise<PlaceOrderResponse> {
  return orderRequest<PlaceOrderResponse>("/orders", "POST", { addressId });
}

// CUSTOMER: the logged-in customer's own orders, newest first
export async function getOrders(): Promise<OrderResponse[]> {
  return orderRequest<OrderResponse[]>("/orders", "GET");
}

// CUSTOMER: one of the customer's own orders
export async function getOrder(orderId: number): Promise<OrderResponse> {
  return orderRequest<OrderResponse>(`/orders/${orderId}`, "GET");
}

// CUSTOMER: cancel an order. Only works while it is still PLACED
export async function cancelOrder(orderId: number): Promise<OrderResponse> {
  return orderRequest<OrderResponse>(`/orders/${orderId}/cancel`, "PUT");
}

// ADMIN: GET /api/admin/orders, every customer's orders
export async function getAllOrders(): Promise<OrderResponse[]> {
  return orderRequest<OrderResponse[]>("/admin/orders", "GET");
}

// ADMIN: one order by id. The backend has no endpoint for a single order, so
// take it from the full list
export async function getAdminOrder(orderId: number): Promise<OrderResponse> {
  const order = (await getAllOrders()).find((o) => o.orderId === orderId);

  if (!order) {
    throw new Error("Order not found.");
  }

  return order;
}

// ADMIN: PATCH /api/admin/orders/{id}/status
export async function updateOrderStatus(
  orderId: number,
  status: OrderStatus,
): Promise<OrderResponse> {
  return orderRequest<OrderResponse>(
    `/admin/orders/${orderId}/status`,
    "PATCH",
    {
      status,
    },
  );
}
