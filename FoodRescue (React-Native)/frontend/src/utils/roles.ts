// Words for the roles, as people should read them.
import { Role } from "../models/auth";

const LABELS: Record<Role, string> = {
  DONOR: "Donor",
  ORGANISATION: "Recipient organisation",
  OPERATOR: "Operator",
};

export const roleLabel = (role: Role): string => LABELS[role];
