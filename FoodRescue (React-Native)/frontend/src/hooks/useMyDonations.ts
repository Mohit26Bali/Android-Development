import { getMyDonations } from "../services/donationService";
import { useLoad } from "./useLoad";

// The logged-in donor's own donations, any status.
export const useMyDonations = () => useLoad(getMyDonations);
