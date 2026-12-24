// The sign-up form: values, checks, and the conversion to what the backend expects.
// No React code here, so it can be tested. The backend checks everything again.
import { RegisterInput } from "../models/auth";
import { isEmail } from "./validation";

export type AccountType = "DONOR" | "ORGANISATION";

export interface SignUpValues {
  accountType: AccountType;
  name: string;
  email: string;
  password: string;
  organisationId: number | null; // only used when accountType is ORGANISATION
}

export const EMPTY_SIGN_UP: SignUpValues = { accountType: "DONOR", name: "", email: "", password: "", organisationId: null };

export type SignUpField = "name" | "email" | "password" | "organisationId";
export type SignUpErrors = Partial<Record<SignUpField, string>>;

export function validateSignUp(v: SignUpValues): SignUpErrors {
  const errors: SignUpErrors = {};
  if (!v.name.trim()) errors.name = "Enter your name";
  else if (v.name.trim().length > 100) errors.name = "Name can be at most 100 characters";

  if (!v.email.trim()) errors.email = "Enter your email address";
  else if (!isEmail(v.email)) errors.email = "Enter a valid email address";
  else if (v.email.trim().length > 150) errors.email = "Email can be at most 150 characters";

  // Same rule as the backend: 8 to 72 characters (72 is the most the password hashing uses)
  if (!v.password) errors.password = "Choose a password";
  else if (v.password.length < 8 || v.password.length > 72) errors.password = "Password must be 8 to 72 characters";

  if (v.accountType === "ORGANISATION" && v.organisationId === null) errors.organisationId = "Choose your organisation";
  return errors;
}

/** Form values -> the request body. Call only after validateSignUp found no errors. */
export function toRegisterInput(v: SignUpValues): RegisterInput {
  const input: RegisterInput = { name: v.name.trim(), email: v.email.trim(), password: v.password, role: v.accountType };
  if (v.accountType === "ORGANISATION" && v.organisationId !== null) input.organisationId = v.organisationId;
  return input;
}

/** Messages the backend sends per field -> form fields. */
export function mapSignUpFieldErrors(fieldErrors: Record<string, string>): SignUpErrors {
  const errors: SignUpErrors = {};
  for (const field of ["name", "email", "password", "organisationId"] as SignUpField[]) if (fieldErrors[field]) errors[field] = fieldErrors[field];
  return errors;
}
