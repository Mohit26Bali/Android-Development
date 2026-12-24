// Loads one donation by its id for the details screen (with refresh and retry, via useLoad).
import { useCallback } from "react";

import { getDonation } from "../services/donationService";
import { useLoad } from "./useLoad";

export function useDonationDetails(donationId: number) {
  const load = useCallback(() => getDonation(donationId), [donationId]);
  return useLoad(load);
}
