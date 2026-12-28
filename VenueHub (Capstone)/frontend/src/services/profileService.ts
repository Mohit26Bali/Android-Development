/**
 * profileService.ts: the profile calls, including sign-up steps 2 and 3.
 *
 * Layer:   service
 * Uses:    api.ts, models/profile.ts
 * Used by: useContactStep (steps 2), useInterestsStep (step 3), and later the Profile screen
 * Why:     each step of sign-up is saved on its own, so a person who stops halfway can carry on at the next
 *          sign-in. The backend checks the order (step 3 needs step 2) and every field.
 */
import { ContactInput, Profile, UsageType } from "../models/profile";
import { request } from "./api";

/** GET /users/me: my details, including whether sign-up is finished. */
export function getProfile(): Promise<Profile> {
  return request<Profile>("GET", "/users/me");
}

/** PUT /users/me: step 2. The backend normalises the phone to 10 digits and checks every part of the address. */
export function saveContact(input: ContactInput): Promise<Profile> {
  return request<Profile>("PUT", "/users/me", {
    phone: input.phone.trim(),
    addressLine: input.addressLine.trim(),
    city: input.city.trim(),
    pinCode: input.pinCode.trim(),
  });
}

/** PUT /users/me/interests: step 3. An empty list means "skip", and it also finishes sign-up. */
/** PUT /users/me/name: changes the name. (The email cannot be changed.) */
export function saveName(name: string): Promise<Profile> {
  return request<Profile>("PUT", "/users/me/name", { name: name.trim() });
}

/** PUT /users/me/password. A wrong current password is a 401 with a field error on currentPassword. */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await request<null>("PUT", "/users/me/password", { currentPassword, newPassword });
}

export function saveInterests(interests: UsageType[]): Promise<Profile> {
  return request<Profile>("PUT", "/users/me/interests", { interests });
}
