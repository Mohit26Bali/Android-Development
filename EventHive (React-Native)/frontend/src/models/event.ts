export type CategoryCode = "TECHNOLOGY" | "CULTURE" | "SPORTS" | "COMMUNITY";
export type RegistrationStatus = "ACTIVE" | "WAITING" | "CANCELLED";

export interface Mine {
  id: number;
  registrationReference: string;
  status: RegistrationStatus;
  /** Only while waiting. 1 = gets the next free seat. */
  placeInLine: number | null;
}

export interface EventInfo {
  id: number;
  title: string;
  category: CategoryCode;
  description: string | null;
  venue: string;
  startTime: string;
  endTime: string;
  capacity: number;
  seatsTaken: number;
  seatsLeft: number;
  waiting: number;
  status: "OPEN" | "CANCELLED";
  registrationOpen: boolean;
  organiser: string;
  hosting: boolean;
  mine: Mine | null;
}

export interface NewEvent {
  title: string;
  category: CategoryCode;
  description?: string;
  venue: string;
  startTime: string;
  endTime: string;
  capacity: number;
}
