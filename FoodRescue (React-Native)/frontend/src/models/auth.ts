// Models = the shapes of the data the app sends to and receives from the backend.
// They match the backend's Java classes (AuthResponse, LoginRequest, RegisterRequest).
// TypeScript uses them to warn us when we misspell a field or forget one.

// The three kinds of account. The backend decides what each role may do.
export type Role = "DONOR" | "ORGANISATION" | "OPERATOR";

// What the backend returns after login or sign-up. The app keeps this while logged in.
export interface Session {
  token: string; // the JWT, sent on every later request
  userId: number;
  name: string;
  role: Role;
  organisationId: number | null; // only ORGANISATION accounts have one
}

// What we send to POST /api/auth/login
export interface LoginInput {
  email: string;
  password: string;
}

// What we send to POST /api/auth/register. The OPERATOR role cannot sign up.
export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: "DONOR" | "ORGANISATION";
  organisationId?: number; // required by the backend when role is ORGANISATION
  phone: string; // 10-digit Indian mobile number (spaces, +91 and a leading 0 are accepted)
  address: string;
}
