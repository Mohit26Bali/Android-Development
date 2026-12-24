// "Edit donation": the form filled with the donation, the checks, saving, and an optional new photo.
import { useRef, useState } from "react";

import { Donation } from "../models/donation";
import { ApiError, errorMessage } from "../services/ApiError";
import { updateDonation, uploadDonationPhoto } from "../services/donationService";
import {
  DonationFormErrors,
  DonationFormField,
  DonationFormValues,
  mapBackendFieldErrors,
  toUpdateInput,
  validateDonationForm,
  valuesFromDonation,
} from "../utils/donationForm";
import { haptics } from "../utils/haptics";
import { toPhotoPart } from "../utils/photoUpload";
import { usePhotoPicker } from "./usePhotoPicker";

export interface SavedInfo {
  photoFailed: string | null; // the changes are saved, but the new photo could not be added
}

export function useEditDonation(donation: Donation, onSaved: (info: SavedInfo) => void) {
  const picker = usePhotoPicker();
  const [values, setValues] = useState<DonationFormValues>(() => valuesFromDonation(donation));
  const [errors, setErrors] = useState<DonationFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [shakeSignal, setShakeSignal] = useState(0);
  const busy = useRef(false);

  function setField<K extends keyof DonationFormValues>(key: K, value: DonationFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key as DonationFormField]: undefined }));
    setFormError(null);
  }

  async function submit() {
    if (busy.current) return;
    const found = validateDonationForm(values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      setShakeSignal((n) => n + 1);
      haptics.error();
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      await updateDonation(donation.id, toUpdateInput(values, donation));
      let photoFailed: string | null = null;
      if (picker.photo) {
        try {
          await uploadDonationPhoto(donation.id, toPhotoPart(picker.photo));
        } catch (e) {
          photoFailed = errorMessage(e);
        }
      }
      if (photoFailed) haptics.error();
      else haptics.success();
      onSaved({ photoFailed });
    } catch (e) {
      haptics.error();
      if (e instanceof ApiError && Object.keys(e.fieldErrors).length > 0) {
        setErrors(mapBackendFieldErrors(e.fieldErrors));
        setShakeSignal((n) => n + 1);
      } else setFormError(errorMessage(e)); // e.g. "already been reserved by an organisation"
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { values, errors, formError, submitting, shakeSignal, setField, submit, picker };
}
