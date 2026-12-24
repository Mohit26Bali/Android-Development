import type { EventInfo, RegistrationStatus } from "./event";

export interface Registration {
  id: number;
  registrationReference: string;
  participantName: string;
  contact: string;
  note: string | null;
  status: RegistrationStatus;
  placeInLine: number | null;
  /** The time or the venue changed after this person registered. */
  eventMoved: boolean;
  event: EventInfo;
}

export interface NewRegistration {
  participantName: string;
  contact: string;
  note?: string;
  waitlist: boolean;
  clientKey: string;
}

/** Somebody on the organiser's list. */
export type Person = Pick<Registration, "id" | "registrationReference" | "participantName" | "contact" | "note" | "status">;
