import { CreateDonationInput, Donation, DonationCategory } from "../models/donation";
import { Reservation } from "../models/reservation";
import { request } from "./api";

export const getDonations = (category?: DonationCategory) =>
  request<Donation[]>("GET", category ? `/api/donations?category=${category}` : "/api/donations");

export const getMyDonations = () => request<Donation[]>("GET", "/api/donations/mine");

export const getReservedDonations = () => request<Donation[]>("GET", "/api/donations/reserved");

export const getDonation = (id: number) => request<Donation>("GET", `/api/donations/${id}`);

export const createDonation = (input: CreateDonationInput) =>
  request<Donation>("POST", "/api/donations", input);

// The backend needs a JSON body, so an empty note still sends {}
export const reserveDonation = (id: number, pickupNote?: string) =>
  request<Reservation>("POST", `/api/donations/${id}/reserve`, pickupNote ? { pickupNote } : {});

export const completeDonation = (id: number) =>
  request<Donation>("PATCH", `/api/donations/${id}/complete`);
