import { Reservation } from "../models/reservation";
import { request } from "./api";

export const getMyReservations = () => request<Reservation[]>("GET", "/api/reservations");
