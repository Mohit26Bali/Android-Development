// Finds an organisation's name in the list the backend sends.
import { Organisation } from "../models/organisation";

export function findOrganisationName(organisations: Organisation[], id: number): string | null {
  return organisations.find((o) => o.id === id)?.name ?? null;
}
