// Discover: which category is chosen, and the donations for it.
// Changing the category loads that category's donations from scratch.
import { useCallback, useState } from "react";

import { DonationCategory } from "../models/donation";
import { getDonations } from "../services/donationService";
import { useLoad } from "./useLoad";

export function useDiscover() {
  const [category, setCategory] = useState<DonationCategory | null>(null);
  const load = useCallback(() => getDonations(category ?? undefined), [category]);
  return { category, setCategory, ...useLoad(load) };
}
