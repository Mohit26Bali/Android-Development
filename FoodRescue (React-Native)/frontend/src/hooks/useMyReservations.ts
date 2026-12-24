import { getMyReservations } from "../services/reservationService";
import { useLoad } from "./useLoad";

// The logged-in organisation's reservations (the loader never changes, so it can live outside the hook).
export const useMyReservations = () => useLoad(getMyReservations);
