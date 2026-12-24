import type { Commute } from "../state/commuteStore";

export interface User {
  id: number;
  name: string;
  email: string;
  role: "RIDER" | "OPERATOR";
  commute: Commute | null;
  /** Shared rides that made a bus visible to others. */
  ridesHelped: number;
}

export interface Session {
  token: string;
  user: User;
}
