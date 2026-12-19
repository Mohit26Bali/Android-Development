import { API_BASE_URL } from "./api";
import { getToken } from "./tokenService";
import type { Address, AddressRequest } from "../types/address";

const ADDRESS_URL = `${API_BASE_URL}/customers/addresses`;

async function addressRequest<T>(
  endpoint: string,
  method: string,
  body?: AddressRequest,
): Promise<T> {
  const token = await getToken();

  if (!token) {
    throw new Error("Authentication required. Please log in.");
  }

  const response = await fetch(`${ADDRESS_URL}${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  if (!response.ok) {
    const errorMessage = await response.text();

    if (response.status === 401) {
      throw new Error("Session expired. Please log in again.");
    }

    if (response.status === 403) {
      throw new Error("You are not authorized to manage addresses.");
    }

    if (response.status === 404) {
      throw new Error("Address not found.");
    }

    throw new Error(
      errorMessage || `Address operation failed. HTTP ${response.status}`,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function getAddresses(): Promise<Address[]> {
  return addressRequest<Address[]>("", "GET");
}

export async function addAddress(address: AddressRequest): Promise<Address> {
  return addressRequest<Address>("", "POST", address);
}

export async function updateAddress(
  id: number,
  address: AddressRequest,
): Promise<Address> {
  return addressRequest<Address>(`/${id}`, "PUT", address);
}

export async function deleteAddress(id: number): Promise<void> {
  return addressRequest<void>(`/${id}`, "DELETE");
}

export async function setDefaultAddress(id: number): Promise<Address> {
  return addressRequest<Address>(`/${id}/default`, "PATCH");
}
