import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import type { EventInfo } from "../models/event";
import type { Registration } from "../models/registration";
import { ApiError } from "../services/ApiError";
import { register } from "../services/registrations";
import { useSession } from "../state/sessionStore";
import { haptic } from "../utils/haptics";
import { newKey } from "../utils/newKey";
import { isContact, type Errors } from "../utils/person";
import { useChange } from "./useChange";

export function useRegisterForm(event: EventInfo, onDone: (registration: Registration) => void) {
  const user = useSession((s) => s.user);
  const client = useQueryClient();
  const key = useRef(newKey()); // the same for every try, so a retry never registers twice
  const [values, setValues] = useState({ participantName: user?.name ?? "", contact: user?.email ?? "", note: "" });
  const [errors, setErrors] = useState<Errors>({});

  const send = useChange(
    (waitlist: boolean) =>
      register(event.id, { participantName: values.participantName.trim(), contact: values.contact.trim(), note: values.note.trim() || undefined, waitlist, clientKey: key.current }),
    onDone,
  );

  return {
    values, errors, busy: send.isPending, problem: send.error,
    change: (field: keyof typeof values) => (text: string) => {
      setValues((v) => ({ ...v, [field]: text }));
      setErrors((e) => ({ ...e, [field]: undefined }));
      send.reset();
    },
    /** waitlist is what the button said, so nobody ends up waiting without having agreed to it. */
    submit: (waitlist: boolean) => {
      const problems: Errors = {
        participantName: values.participantName.trim() ? undefined : "Enter your name",
        contact: isContact(values.contact) ? undefined : "Enter an email address or a phone number",
      };
      setErrors(problems);
      if (Object.values(problems).some(Boolean)) return haptic.problem();
      send.mutate(waitlist, {
        onError: (e) => {
          if (!(e instanceof ApiError)) return;
          setErrors(e.fieldErrors);
          if (e.status === 409) void client.invalidateQueries(); // the last seat just went: show the event as it is now
        },
      });
    },
  };
}
