// The list of recipient organisations. It is public (no login needed), because the
// sign-up screen shows it before the user has an account.
import { Organisation } from "../models/organisation";
import { request } from "./api";

export const getOrganisations = () => request<Organisation[]>("GET", "/api/organisations");
