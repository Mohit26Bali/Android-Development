import { getReservedDonations } from "../services/donationService";
import { useLoad } from "./useLoad";

// Operator: donations that are reserved and waiting to be collected.
export const useReservedDonations = () => useLoad(getReservedDonations);
