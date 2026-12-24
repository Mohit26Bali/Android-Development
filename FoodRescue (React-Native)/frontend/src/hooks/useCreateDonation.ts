// The "Create donation" form: values, checks, sending, and the error messages.
import { useRef, useState } from "react";

import { CreateDonationInput } from "../models/donation";
import { createDonation, uploadDonationPhoto } from "../services/donationService";
import { ApiError } from "../services/ApiError";
import {
  DonationFormErrors,
  DonationFormField,
  DonationFormValues,
  EMPTY_DONATION_FORM,
  mapBackendFieldErrors,
  toCreateInput,
  validateDonationForm,
} from "../utils/donationForm";
import { errorMessage } from "../services/ApiError";
import { haptics } from "../utils/haptics";
import { toPhotoPart } from "../utils/photoUpload";
import { usePhotoPicker } from "./usePhotoPicker";

// photoFailed: the donation was published but its photo could not be added (the donor can see why in the message)
export interface CreatedInfo {
  photoFailed: string | null;
}

export function useCreateDonation(onCreated: (info: CreatedInfo) => void) {
  const picker = usePhotoPicker();
  const [values, setValues] = useState<DonationFormValues>(EMPTY_DONATION_FORM);
  const [errors, setErrors] = useState<DonationFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [shakeSignal, setShakeSignal] = useState(0); // goes up each time a submit is rejected, so the bad fields shake
  const busy = useRef(false);

  // Change one field and clear that field's old error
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
      const input: CreateDonationInput = toCreateInput(values);
      const created = await createDonation(input);
      // The donation exists now. A failed photo must not make the donor post it twice, so it is reported, not thrown.
      let photoFailed: string | null = null;
      if (picker.photo) {
        try {
          await uploadDonationPhoto(created.id, toPhotoPart(picker.photo));
        } catch (e) {
          photoFailed = errorMessage(e);
        }
      }
      if (photoFailed) haptics.error();
      else haptics.success();
      setValues(EMPTY_DONATION_FORM); // ready for the next donation
      picker.clear();
      setErrors({});
      onCreated({ photoFailed });
    } catch (e) {
      haptics.error();
      if (e instanceof ApiError && Object.keys(e.fieldErrors).length > 0) {
        setErrors(mapBackendFieldErrors(e.fieldErrors));
        setShakeSignal((n) => n + 1);
      } else setFormError(errorMessage(e));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { values, errors, formError, submitting, shakeSignal, setField, submit, picker };
}
