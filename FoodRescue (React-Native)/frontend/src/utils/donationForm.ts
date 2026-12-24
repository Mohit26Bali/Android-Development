// The "Create donation" form: its values, the checks, and the conversion to what the backend expects.
// No React code here, so it can be tested. The backend checks everything again.
import { CreateDonationInput, Donation, DonationCategory, UpdateDonationInput } from "../models/donation";
import { toLocalIso } from "./format";
import { availableUntilFrom, KEEP_HOURS } from "./pickupTimes";
import { minutesLeft } from "./format";
import { isPositiveWholeNumber } from "./validation";

export interface DonationFormValues {
  title: string;
  category: DonationCategory | null;
  quantity: string; // typed text; turned into a number when sending
  unit: string;
  pickupLocation: string;
  hours: number; // how long the food stays available, from the moment of sending
  description: string;
  allergenNote: string;
}

export const EMPTY_DONATION_FORM: DonationFormValues = {
  title: "",
  category: null,
  quantity: "",
  unit: "",
  pickupLocation: "",
  hours: 4,
  description: "",
  allergenNote: "",
};

export type DonationFormField = "title" | "category" | "quantity" | "unit" | "pickupLocation" | "hours" | "description" | "allergenNote";
export type DonationFormErrors = Partial<Record<DonationFormField, string>>;

// Same limits as the backend
const MAX = { title: 120, unit: 30, pickupLocation: 255, description: 1000, allergenNote: 255, quantity: 100000 };

export function validateDonationForm(v: DonationFormValues): DonationFormErrors {
  const errors: DonationFormErrors = {};
  if (!v.title.trim()) errors.title = "Food name is required";
  else if (v.title.trim().length > MAX.title) errors.title = `Food name can be at most ${MAX.title} characters`;

  if (!v.category) errors.category = "Choose a category";

  if (!v.quantity.trim()) errors.quantity = "Quantity is required";
  else if (!isPositiveWholeNumber(v.quantity)) errors.quantity = "Enter a whole number of 1 or more";
  else if (Number(v.quantity) > MAX.quantity) errors.quantity = `Quantity can be at most ${MAX.quantity}`;

  if (!v.unit.trim()) errors.unit = "Unit is required (for example kg or trays)";
  else if (v.unit.trim().length > MAX.unit) errors.unit = `Unit can be at most ${MAX.unit} characters`;

  if (!v.pickupLocation.trim()) errors.pickupLocation = "Pickup location is required";
  else if (v.pickupLocation.trim().length > MAX.pickupLocation) errors.pickupLocation = `Pickup location can be at most ${MAX.pickupLocation} characters`;

  if (v.description.length > MAX.description) errors.description = `Notes can be at most ${MAX.description} characters`;
  if (v.allergenNote.length > MAX.allergenNote) errors.allergenNote = `Allergen note can be at most ${MAX.allergenNote} characters`;
  return errors;
}

/** Form values -> the request body. Call only after validateDonationForm found no errors. */
export function toCreateInput(v: DonationFormValues, nowMs: number = Date.now()): CreateDonationInput {
  const input: CreateDonationInput = {
    title: v.title.trim(),
    category: v.category as DonationCategory,
    quantity: Number(v.quantity.trim()),
    unit: v.unit.trim(),
    pickupLocation: v.pickupLocation.trim(),
    // counted from the moment the donor taps "Create", not from when they picked the option
    availableUntil: availableUntilFrom(v.hours, nowMs),
  };
  if (v.description.trim()) input.description = v.description.trim();
  if (v.allergenNote.trim()) input.allergenNote = v.allergenNote.trim();
  return input;
}

/** The form filled with an existing donation, for editing. The time is kept unless it has already ended. */
export function valuesFromDonation(d: Donation, nowMs: number = Date.now()): DonationFormValues {
  return {
    title: d.title,
    category: d.category,
    quantity: String(d.quantity),
    unit: d.unit,
    pickupLocation: d.pickupLocation,
    hours: minutesLeft(d.availableUntil, nowMs) > 0 ? KEEP_HOURS : 4,
    description: d.description ?? "",
    allergenNote: d.allergenNote ?? "",
  };
}

/** Form values -> the edit request. "Keep current" sends the old time again; any other choice counts from now. */
export function toUpdateInput(v: DonationFormValues, current: Donation, nowMs: number = Date.now()): UpdateDonationInput {
  const { category: _category, ...rest } = toCreateInput(v, nowMs);
  return { ...rest, availableUntil: v.hours === KEEP_HOURS ? current.availableUntil : rest.availableUntil };
}

/** The backend names its fields like ours, except the time, which the form calls "hours". */
export function mapBackendFieldErrors(fieldErrors: Record<string, string>): DonationFormErrors {
  const errors: DonationFormErrors = {};
  const known: DonationFormField[] = ["title", "category", "quantity", "unit", "pickupLocation", "description", "allergenNote"];
  for (const field of known) if (fieldErrors[field]) errors[field] = fieldErrors[field];
  if (fieldErrors.availableUntil) errors.hours = fieldErrors.availableUntil;
  return errors;
}

export const COMMON_UNITS = ["kg", "portions", "trays", "loaves", "packs", "litres"];

/** The + and - buttons: from what is typed (or nothing) one step up or down, always between 1 and the maximum. */
export function stepQuantity(current: string, delta: number): string {
  const typed = Number.parseInt(current.trim(), 10);
  const base = Number.isFinite(typed) ? typed : 0;
  return String(Math.min(MAX.quantity, Math.max(1, base + delta)));
}

/** Keeps only digits, so letters and symbols can never end up in the quantity box. */
export const digitsOnly = (text: string): string => text.replace(/\D/g, "");

/**
 * What the form would publish, filled with placeholders where nothing is typed yet.
 * The live preview shows it with the real donation card, so the donor sees what organisations will see.
 */
export function draftDonation(v: DonationFormValues, donorName: string, nowMs: number = Date.now(), photoUri: string | null = null): Donation {
  const quantity = Number.parseInt(v.quantity.trim(), 10);
  return {
    id: 1,
    donorId: 0,
    donorName,
    title: v.title.trim() || "Your donation title",
    category: v.category ?? "OTHER",
    description: v.description.trim() || null,
    allergenNote: v.allergenNote.trim() || null,
    quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
    unit: v.unit.trim() || "portions",
    pickupLocation: v.pickupLocation.trim() || "Your pickup address",
    availableUntil: availableUntilFrom(v.hours, nowMs),
    status: "AVAILABLE",
    createdAt: toLocalIso(new Date(nowMs)),
    photoUrl: photoUri,
  };
}
