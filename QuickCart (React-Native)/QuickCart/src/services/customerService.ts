import { API_BASE_URL, readError } from "./api";
import { getToken } from "./tokenService";

export type CustomerProfile = {
  userId: number;
  name: string;
  email: string;
  phoneNumber: string | null;
  role: string;
};

export type UpdateProfileRequest = {
  name: string;
  phoneNumber: string;
};

async function customerRequest<T>(
  method: "GET" | "PUT",
  body?: UpdateProfileRequest,
): Promise<T> {
  const token = await getToken();

  if (!token) {
    throw new Error("Authentication required. Please log in.");
  }

  const response = await fetch(`${API_BASE_URL}/customers/profile`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Session expired. Please log in again.");
    }

    if (response.status === 403) {
      throw new Error("You are not authorized to access this profile.");
    }

    // The backend answers with JSON such as {"error":"Validation failed","fields":{...}}.
    // readError turns that into plain words.
    throw new Error(
      await readError(
        response,
        `Profile request failed. HTTP ${response.status}`,
      ),
    );
  }

  return (await response.json()) as T;
}

export async function getCustomerProfile(): Promise<CustomerProfile> {
  return customerRequest<CustomerProfile>("GET");
}

export async function updateCustomerProfile(
  request: UpdateProfileRequest,
): Promise<CustomerProfile> {
  return customerRequest<CustomerProfile>("PUT", request);
}
