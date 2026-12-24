// The "Create donation" form: values, checks, sending, and the error messages.
import { useRef, useState } from "react";

import { CreateDonationInput } from "../models/donation";
import { createDonation } from "../services/donationService";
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

export function useCreateDonation(onCreated: () => void) {
  const [values, setValues] = useState<DonationFormValues>(EMPTY_DONATION_FORM);
  const [errors, setErrors] = useState<DonationFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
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
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      const input: CreateDonationInput = toCreateInput(values);
      await createDonation(input);
      setValues(EMPTY_DONATION_FORM); // ready for the next donation
      setErrors({});
      onCreated();
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fieldErrors).length > 0) setErrors(mapBackendFieldErrors(e.fieldErrors));
      else setFormError(errorMessage(e));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { values, errors, formError, submitting, setField, submit };
}
