/**
 * useFacilityEditor.ts: the facility form: loading one to change (or a blank one), the checks, and saving.
 *
 * Layer:   hook
 * Uses:    services/adminService, utils/adminForms (values, checks, what is sent), hooks/useSettings (slot length)
 * Used by: screens/FacilityEditScreen
 * Why:     `id` is null for a new facility. To change one, its current details are loaded and shown. Every number is
 *          kept as the text typed, checked on save, then sent as numbers (price in paise). The server may still refuse:
 *          a field problem appears under that field; anything else, such as "This facility has upcoming bookings. Cancel
 *          them before switching it off.", appears above the button. Prices and hours changed here apply to NEW
 *          bookings only; existing bookings keep what they were made with.
 */
import { useEffect, useRef, useState } from "react";

import { FacilityValues } from "../models/admin";
import { ApiError, errorMessage } from "../services/ApiError";
import { listAdminFacilities, saveFacility } from "../services/adminService";
import { facilityPhotoUri } from "../services/facilityService";
import { EMPTY_FACILITY, facilityBody, facilityFieldErrors, facilityToValues, validateFacility } from "../utils/adminForms";
import { FieldErrors } from "../utils/validators";
import { useSettings } from "./useSettings";

export function useFacilityEditor(id: number | null, onSaved: () => void) {
  const settings = useSettings();
  const [values, setValues] = useState<FacilityValues>(EMPTY_FACILITY);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(id !== null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors<keyof FacilityValues>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    if (id === null) return;
    let active = true;
    listAdminFacilities()
      .then((all) => {
        if (!active) return;
        const found = all.find((f) => f.id === id);
        if (found) {
          setValues(facilityToValues(found));
          setPhotoUri(facilityPhotoUri(found.photoUrl));
        }
        else setLoadError("This facility could not be found.");
      })
      .catch((e) => active && setLoadError(errorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id]);

  function setField<K extends keyof FacilityValues>(key: K, value: FacilityValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setFormError(null);
  }

  async function submit() {
    if (busy.current) return;
    const found = validateFacility(values, settings.data?.slotMinutes ?? 60);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      await saveFacility(id, facilityBody(values));
      onSaved();
    } catch (e) {
      const fields = e instanceof ApiError ? facilityFieldErrors(e.fieldErrors) : {};
      if (Object.keys(fields).length > 0) setErrors(fields);
      else setFormError(errorMessage(e));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { values, photoUri, errors, formError, loading, loadError, submitting, setField, submit };
}
