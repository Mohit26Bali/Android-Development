// All calls about donations. Which role may call which one is decided by the backend.
import { CreateDonationInput, Donation, DonationCategory } from "../models/donation";
import { Reservation } from "../models/reservation";
import { request } from "./api";

// Discover: donations that can still be reserved. Optional category filter.
export const getDonations = (category?: DonationCategory) =>
  request<Donation[]>("GET", category ? `/api/donations?category=${category}` : "/api/donations");

// Donor: the donor's own donations, with their status.
export const getMyDonations = () => request<Donation[]>("GET", "/api/donations/mine");

// Operator: reserved donations waiting to be marked as collected.
export const getReservedDonations = () => request<Donation[]>("GET", "/api/donations/reserved");

export const getDonation = (id: number) => request<Donation>("GET", `/api/donations/${id}`);

// Donor: publish a new donation. The backend sets the status to AVAILABLE.
export const createDonation = (input: CreateDonationInput) =>
  request<Donation>("POST", "/api/donations", input);

// Organisation: reserve a donation. The backend answers 409 if someone else got it first.
// It needs a JSON body, so an empty note still sends {}.
export const reserveDonation = (id: number, pickupNote?: string) =>
  request<Reservation>("POST", `/api/donations/${id}/reserve`, pickupNote ? { pickupNote } : {});

// Operator: mark a reserved donation as collected.
export const completeDonation = (id: number) =>
  request<Donation>("PATCH", `/api/donations/${id}/complete`);
