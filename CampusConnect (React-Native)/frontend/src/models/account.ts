export type Role = "MEMBER" | "STAFF";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  contact: string;
}

export interface Session {
  token: string;
  user: User;
}
