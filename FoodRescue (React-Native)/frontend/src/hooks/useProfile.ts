import { getProfile } from "../services/profileService";
import { useLoad } from "./useLoad";

// The logged-in user's own details (phone, address...). Reloads when the Profile tab comes back into view.
export const useProfile = () => useLoad(getProfile);
