// Reservations of the logged-in organisation. The backend finds the organisation from the
// login token, so the app does not send an organisation id.
import { Reservation } from "../models/reservation";
import { request } from "./api";

export const getMyReservations = () => request<Reservation[]>("GET", "/api/reservations");
