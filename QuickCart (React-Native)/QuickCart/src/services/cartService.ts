import { API_BASE_URL, readError, SessionExpiredError } from "./api";
import { getToken } from "./tokenService";

import type {
  CartResponse,
  AddCartItemRequest,
  UpdateCartItemRequest,
} from "../types/cartApi";

async function cartRequest<T>(
  endpoint: string,
  method: string,
  body?: object,
): Promise<T> {
  const token = await getToken();

  if (!token) {
    throw new SessionExpiredError("Please log in again");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/cart${endpoint}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error("Cannot reach the QuickCart server. Is the backend running?");
  }

  // The token has expired or is not valid any more
  if (response.status === 401) {
    throw new SessionExpiredError("Your session has ended. Please log in again");
  }

  if (!response.ok) {
    throw new Error(
      await readError(response, `Cart operation failed. HTTP ${response.status}`),
    );
  }

  return (await response.json()) as T;
}

// Fetch the authenticated customer's cart
export async function getCart(): Promise<CartResponse> {
  return cartRequest<CartResponse>("", "GET");
}

// Add a product to the cart
export async function addCartItem(
  request: AddCartItemRequest,
): Promise<CartResponse> {
  return cartRequest<CartResponse>("/items", "POST", request);
}

// Update cart item quantity
export async function updateCartItem(
  itemId: number,
  request: UpdateCartItemRequest,
): Promise<CartResponse> {
  return cartRequest<CartResponse>(`/items/${itemId}`, "PUT", request);
}

// Remove an item from the cart
export async function removeCartItem(itemId: number): Promise<CartResponse> {
  return cartRequest<CartResponse>(`/items/${itemId}`, "DELETE");
}

// Clear the complete cart
export async function clearCart(): Promise<CartResponse> {
  return cartRequest<CartResponse>("", "DELETE");
}
