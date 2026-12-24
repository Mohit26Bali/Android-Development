import type { Item } from "./item";

export type ClaimStatus = "SUBMITTED" | "APPROVED" | "REJECTED";

export interface Claim {
  id: number;
  item: Item;
  claimantName: string;
  contact: string;
  identifyingDetails: string;
  status: ClaimStatus;
  decisionNote: string | null;
  /** Null for the desk. */
  reference: string | null;
  /** Only for the claimant, from the approval to the pickup. */
  pickupCode: string | null;
  mine: boolean;
  createdAt: string;
  reviewedAt: string | null;
  handedOverAt: string | null;
}

export interface NewClaim {
  claimantName?: string;
  contact?: string;
  identifyingDetails: string;
  /** The claimant's own post about losing it. */
  lostReference?: string;
  clientKey: string;
}

export interface Claimed {
  message: string;
  reference: string;
  claim: Claim;
}

export interface Desk {
  toReview: Claim[];
  toHandOver: Claim[];
  notReceived: Item[];
  waitingLong: Item[];
}
