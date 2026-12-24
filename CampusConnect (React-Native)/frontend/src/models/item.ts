export type ReportType = "LOST" | "FOUND";
export type ItemStatus = "OPEN" | "RETURNED" | "WITHDRAWN";
export type CategoryCode = "ID_CARD" | "WALLET" | "PHONE" | "LAPTOP" | "HEADPHONES" | "KEYS" | "BOTTLE" | "BOOK" | "BAG" | "CLOTHING" | "OTHER";

export interface Category {
  code: CategoryCode;
  name: string;
  /** A found one is listed without its name and description. */
  sensitive: boolean;
  /** What a claimant is asked when the finder writes no question. */
  question: string;
}

export interface Location {
  id: number;
  name: string;
  building: string;
}

/** Dates are "2026-12-26"; moments are ISO in UTC. */
export interface Item {
  id: number;
  reportType: ReportType;
  category: CategoryCode;
  itemName: string;
  description: string | null;
  location: Location;
  eventDate: string;
  status: ItemStatus;
  limited: boolean;
  question: string | null;
  createdAt: string;
  /** Only for the desk and the person who posted it. */
  details: {
    /** Null for the desk. */
    reference: string | null;
    reporterName: string | null;
    contact: string | null;
    privateDetail: string | null;
    hasPhoto: boolean;
    receivedAt: string | null;
  } | null;
}

export interface Match {
  item: Item;
  reasons: string[];
}

export interface ItemDetails {
  item: Item;
  canClaim: boolean;
  canClose: boolean;
  matches: Match[];
}

export interface NewReport {
  reportType: ReportType;
  itemName: string;
  category: CategoryCode;
  description?: string;
  locationId: number;
  eventDate: string;
  question?: string;
  privateDetail?: string;
  reporterName?: string;
  contact?: string;
  /** Random id, so sending the same report twice stores it once. */
  clientKey: string;
}

export interface Reported {
  message: string;
  reference: string;
  item: Item;
  matches: Match[];
}
