// The sign-up form: values, checks, and the conversion to what the backend expects.
// No React code here, so it can be tested. The backend checks everything again.
import { RegisterInput } from "../models/auth";
import { passwordProblem } from "./password";
import { normalizePhone, phoneProblem } from "./phone";
import { isEmail } from "./validation";

export type AccountType = "DONOR" | "ORGANISATION";

export interface SignUpValues {
  accountType: AccountType;
  name: string;
  email: string;
  password: string;
  phone: string;
  address: string;
  organisationId: number | null; // only used when accountType is ORGANISATION
}

export const EMPTY_SIGN_UP: SignUpValues = { accountType: "DONOR", name: "", email: "", password: "", phone: "", address: "", organisationId: null };

export type SignUpField = "name" | "email" | "password" | "phone" | "address" | "organisationId";
export type SignUpErrors = Partial<Record<SignUpField, string>>;

export function validateSignUp(v: SignUpValues): SignUpErrors {
  const errors: SignUpErrors = {};
  if (!v.name.trim()) errors.name = "Enter your name";
  else if (v.name.trim().length > 100) errors.name = "Name can be at most 100 characters";

  if (!v.email.trim()) errors.email = "Enter your email address";
  else if (!isEmail(v.email)) errors.email = "Enter a valid email address";
  else if (v.email.trim().length > 150) errors.email = "Email can be at most 150 characters";

  // Same rules as the backend: length, upper and lower case, a number, a special character, and not a common password
  if (!v.password) errors.password = "Choose a password";
  else {
    const problem = passwordProblem(v.password);
    if (problem) errors.password = problem;
  }

  const phone = phoneProblem(v.phone);
  if (phone) errors.phone = phone;

  if (!v.address.trim()) errors.address = "Enter your address";
  else if (v.address.trim().length < 10) errors.address = "Enter the full address (10 to 255 characters)";
  else if (v.address.trim().length > 255) errors.address = "Address can be at most 255 characters";

  if (v.accountType === "ORGANISATION" && v.organisationId === null) errors.organisationId = "Choose your organisation";
  return errors;
}

/** Form values -> the request body. Call only after validateSignUp found no errors. */
export function toRegisterInput(v: SignUpValues): RegisterInput {
  const input: RegisterInput = {
    name: v.name.trim(),
    email: v.email.trim(),
    password: v.password,
    role: v.accountType,
    phone: normalizePhone(v.phone) ?? v.phone.trim(),
    address: v.address.trim(),
  };
  if (v.accountType === "ORGANISATION" && v.organisationId !== null) input.organisationId = v.organisationId;
  return input;
}

/** Messages the backend sends per field -> form fields. */
export function mapSignUpFieldErrors(fieldErrors: Record<string, string>): SignUpErrors {
  const errors: SignUpErrors = {};
  for (const field of ["name", "email", "password", "phone", "address", "organisationId"] as SignUpField[]) if (fieldErrors[field]) errors[field] = fieldErrors[field];
  return errors;
}
