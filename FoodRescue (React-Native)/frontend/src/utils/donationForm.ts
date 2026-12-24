// The "Create donation" form: its values, the checks, and the conversion to what the backend expects.
// No React code here, so it can be tested. The backend checks everything again.
import { CreateDonationInput, DonationCategory } from "../models/donation";
import { availableUntilFrom } from "./pickupTimes";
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

/** The backend names its fields like ours, except the time, which the form calls "hours". */
export function mapBackendFieldErrors(fieldErrors: Record<string, string>): DonationFormErrors {
  const errors: DonationFormErrors = {};
  const known: DonationFormField[] = ["title", "category", "quantity", "unit", "pickupLocation", "description", "allergenNote"];
  for (const field of known) if (fieldErrors[field]) errors[field] = fieldErrors[field];
  if (fieldErrors.availableUntil) errors.hours = fieldErrors.availableUntil;
  return errors;
}
