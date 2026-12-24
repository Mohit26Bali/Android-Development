// Donation models. They match the backend's DonationResponse and CreateDonationRequest.

// Must be written exactly like the backend's DonationCategory enum.
export type DonationCategory =
  | "BAKERY"
  | "COOKED_MEALS"
  | "FRUITS_VEGETABLES"
  | "DAIRY"
  | "GROCERIES"
  | "OTHER";

// Life of a donation: AVAILABLE -> RESERVED (by an organisation) -> COMPLETED (picked up).
// A donor can also WITHDRAW a donation nobody has reserved yet.
export type DonationStatus = "AVAILABLE" | "RESERVED" | "COMPLETED" | "WITHDRAWN";

// One donation as the backend returns it.
export interface Donation {
  id: number;
  donorId: number;
  donorName: string;
  title: string;
  category: DonationCategory;
  description: string | null; // optional on the backend, so it can be null
  allergenNote: string | null; // optional too
  quantity: number;
  unit: string; // e.g. "kg", "trays"
  pickupLocation: string;
  availableUntil: string; // local time without a zone, e.g. "2026-12-25T18:30:00"
  status: DonationStatus;
  createdAt: string;
  photoUrl: string | null; // "/api/donations/7/photo" when the donor added a photo, otherwise null (a local file address in the form preview)
}

// What "Edit donation" sends: the same as creating, without the category (it cannot change after publishing).
export type UpdateDonationInput = Omit<CreateDonationInput, "category">;

// What the "Create donation" form sends. The donor's name is not included:
// the backend takes it from the logged-in user.
export interface CreateDonationInput {
  title: string;
  category: DonationCategory;
  quantity: number;
  unit: string;
  pickupLocation: string;
  availableUntil: string; // same local-time format as above
  description?: string;
  allergenNote?: string;
}
