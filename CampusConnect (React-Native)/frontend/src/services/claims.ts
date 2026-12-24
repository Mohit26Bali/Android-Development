import type { Claim, Claimed, Desk, NewClaim } from "../models/claim";
import { request } from "./api";

const signedIn = { auth: "required" } as const;

export const sendClaim = (itemId: number, claim: NewClaim) => request<Claimed>("POST", `/items/${itemId}/claims`, claim, { auth: "optional" });
export const getMyClaims = () => request<Claim[]>("GET", "/claims/mine", undefined, signedIn);
export const getClaimByReference = (reference: string) => request<Claim>("GET", `/claims/by-reference/${encodeURIComponent(reference)}`);

// For the desk
export const getDesk = () => request<Desk>("GET", "/desk", undefined, signedIn);
export const getClaimsOf = (itemId: number) => request<Claim[]>("GET", `/items/${itemId}/claims`, undefined, signedIn);
export const reviewClaim = (id: number, status: "APPROVED" | "REJECTED", note?: string) => request<Claim>("PATCH", `/claims/${id}/status`, { status, note }, signedIn);
export const handOver = (id: number, code: string) => request<Claim>("POST", `/claims/${id}/handover`, { code }, signedIn);
