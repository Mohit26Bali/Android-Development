import type { Role } from "./pickup";
import type { Society } from "./society";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  /** Null for a collector, who visits many. */
  society: Society | null;
  home: string | null;
  contact: string | null;
}

export interface Session {
  token: string;
  user: User;
}
