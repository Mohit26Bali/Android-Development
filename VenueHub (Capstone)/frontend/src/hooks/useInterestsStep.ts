/**
 * useInterestsStep.ts: sign-up step 3 (what will you use VenueHub for?), everything except drawing it.
 *
 * Layer:   hook
 * Uses:    models/profile (UsageType), services/profileService (save the choices), services/ApiError,
 *          store (mark sign-up finished)
 * Used by: screens/InterestsScreen
 * Why:     any number of the six choices can be picked, or none: "Skip for now" saves an empty list.
 *          Either way the backend marks sign-up as finished, and this hook then updates the saved sign-in
 *          (onboardingDone). Navigation sees that and opens the main screens by itself, so no redirect is
 *          written here.
 */
import { useRef, useState } from "react";

import { UsageType } from "../models/profile";
import { saveInterests } from "../services/profileService";
import { errorMessage } from "../services/ApiError";
import { useAuth } from "../store";

export function useInterestsStep() {
  const { updateSession } = useAuth();
  const [selected, setSelected] = useState<UsageType[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);

  /** Adds the choice if it is not picked, removes it if it is. */
  function toggle(type: UsageType) {
    setSelected((current) => (current.includes(type) ? current.filter((t) => t !== type) : [...current, type]));
    setFormError(null);
  }

  async function save(choices: UsageType[]) {
    if (busy.current) return;
    busy.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      await saveInterests(choices);
      await updateSession({ onboardingDone: true });
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { selected, formError, submitting, toggle, finish: () => save(selected), skip: () => save([]) };
}
