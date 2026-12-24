// Reservations of the logged-in organisation. The backend finds the organisation from the
// login token, so the app does not send an organisation id.
import { Reservation } from "../models/reservation";
import { request } from "./api";

export const getMyReservations = () => request<Reservation[]>("GET", "/api/reservations");

// The organisation gives a reservation back. The donation becomes available to others again.
// The backend answers 409 if the food was already collected or the reservation was already cancelled.
export const cancelReservation = (id: number) => request<Reservation>("PATCH", `/api/reservations/${id}/cancel`);
