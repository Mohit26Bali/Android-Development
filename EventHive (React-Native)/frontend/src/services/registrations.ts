import type { NewRegistration, Registration } from "../models/registration";
import { request } from "./api";

const required = { auth: "required" } as const;

export const getMyRegistrations = () => request<Registration[]>("GET", "/registrations", undefined, required);
export const register = (eventId: number, body: NewRegistration) => request<Registration>("POST", `/events/${eventId}/register`, body, required);
export const cancelRegistration = (id: number) => request<Registration>("PATCH", `/registrations/${id}/cancel`, undefined, required);
