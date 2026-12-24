// PHASE 2: names shown to the user for each category.
// The backend uses codes like COOKED_MEALS; people should read "Cooked meals".
import { DonationCategory } from "../models/donation";

// Record<...> makes TypeScript complain if we ever forget a category here.
export const CATEGORY_LABELS: Record<DonationCategory, string> = {
  BAKERY: "Bakery",
  COOKED_MEALS: "Cooked meals",
  FRUITS_VEGETABLES: "Fruits & veg",
  DAIRY: "Dairy",
  GROCERIES: "Groceries",
  OTHER: "Other",
};

// The list of all categories in display order, used for the filter chips and the create form.
export const CATEGORIES = Object.keys(CATEGORY_LABELS) as DonationCategory[];
