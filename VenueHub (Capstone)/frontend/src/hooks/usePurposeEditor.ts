/**
 * usePurposeEditor.ts: the purpose form: loading one to change (or a blank one), the checks, and saving.
 *
 * Layer:   hook
 * Uses:    services/adminService, utils/adminForms
 * Used by: screens/PurposeEditScreen
 * Why:     same shape as useFacilityEditor. A purpose is switched off, never deleted, so bookings that were made for it
 *          keep their label. A name that is already taken comes back from the server as a problem with the name field.
 */
import { useEffect, useRef, useState } from "react";

import { PurposeValues } from "../models/admin";
import { ApiError, errorMessage } from "../services/ApiError";
import { listAdminPurposes, savePurpose } from "../services/adminService";
import { EMPTY_PURPOSE, purposeBody, purposeFieldErrors, purposeToValues, validatePurpose } from "../utils/adminForms";
import { FieldErrors } from "../utils/validators";

export function usePurposeEditor(id: number | null, onSaved: () => void) {
  const [values, setValues] = useState<PurposeValues>(EMPTY_PURPOSE);
  const [loading, setLoading] = useState(id !== null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors<keyof PurposeValues>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    if (id === null) return;
    let active = true;
    listAdminPurposes()
      .then((all) => {
        if (!active) return;
        const found = all.find((p) => p.id === id);
        if (found) setValues(purposeToValues(found));
        else setLoadError("This purpose could not be found.");
      })
      .catch((e) => active && setLoadError(errorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id]);

  function setField<K extends keyof PurposeValues>(key: K, value: PurposeValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setFormError(null);
  }

  async function submit() {
    if (busy.current) return;
    const found = validatePurpose(values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      await savePurpose(id, purposeBody(values));
      onSaved();
    } catch (e) {
      const fields = e instanceof ApiError ? purposeFieldErrors(e.fieldErrors) : {};
      if (Object.keys(fields).length > 0) setErrors(fields);
      else setFormError(errorMessage(e));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { values, errors, formError, loading, loadError, submitting, setField, submit };
}
