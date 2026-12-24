// The logged-in user's own details. It matches the backend's ProfileResponse.
import { Role } from "./auth";

export interface Profile {
  id: number;
  name: string;
  email: string;
  role: Role;
  phone: string; // 10 digits, e.g. "9876543210"
  address: string;
  organisationId: number | null;
  organisationName: string | null;
}
