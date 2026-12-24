import { getStats } from "../services/statsService";
import { useLoad } from "./useLoad";

// The impact numbers. They reload when the screen comes back into view, so a fresh pickup shows up.
export const useStats = () => useLoad(getStats);
