/**
 * useContactStep.ts: sign-up step 2 (phone and address), everything except drawing it.
 *
 * Layer:   hook
 * Uses:    utils/validators, services/profileService (load what is already saved, save the details), services/ApiError
 * Used by: screens/ContactScreen
 * Why:     the address is asked in three parts (house number and street, city, PIN code) so each can be checked.
 *          A person may stop after step 1 and come back later, or have saved step 2 already. The fields are
 *          pre-filled from the profile so nothing is typed twice. `onDone` is given by the screen, which
 *          knows where step 3 is; the hook only knows that the details were saved.
 */
import { useEffect, useRef, useState } from "react";

import { getProfile, saveContact } from "../services/profileService";
import { ApiError, errorMessage } from "../services/ApiError";
import { phoneForInput } from "../utils/phone";
import { ContactValues, FieldErrors, contactFieldErrors, validateContact } from "../utils/validators";

const EMPTY: ContactValues = { phone: "", addressLine: "", city: "", pinCode: "" };

export function useContactStep(onDone: () => void) {
  const [values, setValues] = useState<ContactValues>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<keyof ContactValues>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);

  // Fill in what is already saved, but never overwrite what the person has started typing.
  useEffect(() => {
    let active = true;
    getProfile()
      .then((profile) => {
        if (!active) return;
        setValues((current) => ({
          phone: current.phone || (profile.phone ? phoneForInput(profile.phone) : ""),
          addressLine: current.addressLine || profile.addressLine || "",
          city: current.city || profile.city || "",
          pinCode: current.pinCode || profile.pinCode || "",
        }));
      })
      .catch(() => undefined); // not being able to pre-fill is not a problem
    return () => {
      active = false;
    };
  }, []);

  function setField(key: keyof ContactValues, value: string) {
    // The PIN code is digits only, at most six, so letters never get into the box.
    const cleaned = key === "pinCode" ? value.replace(/\D/g, "").slice(0, 6) : value;
    setValues((current) => ({ ...current, [key]: cleaned }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setFormError(null);
  }

  async function submit() {
    if (busy.current) return;
    const found = validateContact(values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      await saveContact(values);
      onDone();
    } catch (e) {
      const fields = e instanceof ApiError ? contactFieldErrors(e.fieldErrors) : {};
      if (Object.keys(fields).length > 0) setErrors(fields);
      else setFormError(errorMessage(e));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { values, errors, formError, submitting, setField, submit };
}
