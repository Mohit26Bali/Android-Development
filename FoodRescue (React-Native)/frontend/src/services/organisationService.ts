import { Organisation } from "../models/organisation";
import { request } from "./api";

export const getOrganisations = () => request<Organisation[]>("GET", "/api/organisations");
