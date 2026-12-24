// The name of the logged-in organisation (the login only knows its number).
// Returns null while loading or if it cannot be found, and the screen shows a fallback.
import { useEffect, useState } from "react";

import { getOrganisations } from "../services/organisationService";
import { findOrganisationName } from "../utils/organisations";

export function useOrganisationName(organisationId: number | null): string | null {
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    if (organisationId === null) return;
    let cancelled = false; // the screen may close before the answer arrives
    getOrganisations()
      .then((list) => {
        if (!cancelled) setName(findOrganisationName(list, organisationId));
      })
      .catch(() => {
        // Not worth an error message: the screen falls back to showing the number
      });
    return () => {
      cancelled = true;
    };
  }, [organisationId]);

  return name;
}
