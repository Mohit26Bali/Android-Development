/**
 * useEditProfile.ts: the Edit profile form: name, phone and address, and what the member uses VenueHub for.
 *
 * Layer:   hook
 * Uses:    services/profileService (load and the three saves), store (to keep the shown name current), utils (the checks)
 * Used by: screens/EditProfileScreen
 * Why:     the server saves the name, the contact details and the interests with three separate calls, so this hook runs
 *          them one after another and stops at the first that fails, with the problem under the right box. A step that
 *          already succeeded is remembered (the saved name becomes the new "original"), so pressing Save again does not
 *          repeat it. The name is also written to the saved sign-in, so the app greets the member by the new name straight
 *          away. The email cannot be changed (the server has no call for it).
 */
import { useEffect, useRef, useState } from "react";

import { UsageType } from "../models/profile";
import { ApiError, errorMessage } from "../services/ApiError";
import { getProfile, saveContact, saveInterests, saveName } from "../services/profileService";
import { useAuth } from "../store";
import { phoneForInput } from "../utils/phone";
import { ContactValues, FieldErrors, contactFieldErrors, nameProblem, validateContact } from "../utils/validators";

export type ProfileValues = ContactValues & { name: string };
const EMPTY: ProfileValues = { name: "", phone: "", addressLine: "", city: "", pinCode: "" };

const sameSet = (a: UsageType[], b: UsageType[]) => a.length === b.length && a.every((x) => b.includes(x));

export function useEditProfile(onSaved: () => void) {
  const { updateSession } = useAuth();
  const [values, setValues] = useState<ProfileValues>(EMPTY);
  const [interests, setInterests] = useState<UsageType[]>([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors<keyof ProfileValues>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);
  const saved = useRef({ name: "", interests: [] as UsageType[] }); // what the server holds now

  useEffect(() => {
    let active = true;
    getProfile()
      .then((p) => {
        if (!active) return;
        setValues({ name: p.name, phone: p.phone ? phoneForInput(p.phone) : "", addressLine: p.addressLine ?? "", city: p.city ?? "", pinCode: p.pinCode ?? "" });
        setInterests(p.interests);
        setEmail(p.email);
        saved.current = { name: p.name, interests: p.interests };
      })
      .catch((e) => active && setLoadError(errorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  function setField(key: keyof ProfileValues, value: string) {
    const cleaned = key === "pinCode" ? value.replace(/\D/g, "").slice(0, 6) : value; // digits only, at most six
    setValues((current) => ({ ...current, [key]: cleaned }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setFormError(null);
  }

  function toggleInterest(type: UsageType) {
    setInterests((current) => (current.includes(type) ? current.filter((t) => t !== type) : [...current, type]));
    setFormError(null);
  }

  async function submit() {
    if (busy.current) return;
    const found: FieldErrors<keyof ProfileValues> = { ...validateContact(values) };
    const nameIssue = nameProblem(values.name);
    if (nameIssue) found.name = nameIssue;
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      const name = values.name.trim();
      if (name !== saved.current.name) {
        try {
          await saveName(name);
        } catch (e) {
          setErrors({ name: errorMessage(e) });
          return;
        }
        saved.current.name = name;
        await updateSession({ name });
      }
      try {
        await saveContact(values);
      } catch (e) {
        const fields = e instanceof ApiError ? contactFieldErrors(e.fieldErrors) : {};
        if (Object.keys(fields).length > 0) setErrors(fields);
        else setFormError(errorMessage(e));
        return;
      }
      if (!sameSet(interests, saved.current.interests)) {
        try {
          await saveInterests(interests);
        } catch (e) {
          setFormError(errorMessage(e));
          return;
        }
        saved.current.interests = interests;
      }
      onSaved();
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { values, interests, email, loading, loadError, errors, formError, submitting, setField, toggleInterest, submit };
}
