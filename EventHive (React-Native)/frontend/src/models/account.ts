export type Role = "PARTICIPANT" | "ORGANISER";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface Session {
  token: string;
  user: User;
}
