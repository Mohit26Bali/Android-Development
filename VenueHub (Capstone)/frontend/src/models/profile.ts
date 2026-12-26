/**
 * profile.ts: the shapes of the profile data and the sign-up steps (types only, no code).
 *
 * Layer:   model
 * Used by: profileService.ts (the answers of /users/me), the sign-up hooks and usageOptions.ts
 * Why:     they match the backend's ProfileResponse, UpdateContactRequest and InterestsRequest records.
 */
import { Role } from "./auth";

/** What a member says they will use VenueHub for (backend: UsageType). Any number can be chosen. */
export type UsageType = "SPORTS_FITNESS" | "MEETINGS" | "EVENTS_PARTIES" | "CLASSES_WORKSHOPS" | "STUDY_PRACTICE" | "OTHER";

/** The signed-in person's own details (backend: ProfileResponse). phone and address are null until step 2. */
export interface Profile {
  id: number;
  name: string;
  email: string;
  role: Role;
  /** Shown as "+91 98765 43210". */
  phone: string | null;
  /** The whole address on one line, for showing: "12 Lake View Road, Bengaluru - 560001". */
  address: string | null;
  /** The address in parts, for the edit form. */
  addressLine: string | null;
  city: string | null;
  pinCode: string | null;
  interests: UsageType[];
  onboardingDone: boolean;
}

/** Sign-up step 2: what the person types (backend: UpdateContactRequest). */
export interface ContactInput {
  /** The 10 digits, as typed (the "+91" is shown in front by the form). */
  phone: string;
  addressLine: string;
  city: string;
  pinCode: string;
}
