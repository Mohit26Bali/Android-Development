import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import type { Session } from "../models/account";
import { ApiError, messageOf } from "../services/ApiError";
import { useSession } from "../state/sessionStore";
import { haptic } from "../utils/haptics";

/** Checking, sending and errors for the sign-in and sign-up forms. */
export function useAuthForm<T extends Record<string, string>>(
  empty: T,
  check: (values: T) => Partial<Record<keyof T, string>>,
  send: (values: T) => Promise<Session>,
  onDone: () => void,
) {
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const mutation = useMutation({
    mutationFn: send,
    onSuccess: (session) => {
      haptic.success();
      useSession.getState().signIn(session);
      onDone();
    },
    onError: (error) => {
      haptic.problem();
      if (error instanceof ApiError) setErrors(error.fieldErrors);
    },
  });
  return {
    values, errors,
    busy: mutation.isPending,
    problem: mutation.error ? messageOf(mutation.error) : null,
    change: (field: keyof T) => (text: string) => {
      setValues((v) => ({ ...v, [field]: text }));
      setErrors((e) => ({ ...e, [field]: undefined }));
      mutation.reset();
    },
    submit: () => {
      const found = check(values) as Record<string, string | undefined>;
      setErrors(found);
      if (Object.values(found).some(Boolean)) haptic.problem();
      else mutation.mutate(values);
    },
  };
}

export const isEmail = (text: string) => /^\S+@\S+\.\S+$/.test(text.trim());
