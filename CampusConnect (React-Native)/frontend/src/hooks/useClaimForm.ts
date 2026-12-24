import { useRef, useState } from "react";

import type { Claimed } from "../models/claim";
import type { Item } from "../models/item";
import { ApiError } from "../services/ApiError";
import { sendClaim } from "../services/claims";
import { useGuest } from "../state/guestStore";
import { useSession } from "../state/sessionStore";
import { haptic } from "../utils/haptics";
import { newKey } from "../utils/newKey";
import { guestProblems, optional, type Errors } from "../utils/person";
import { useMyPosts } from "./queries";
import { useChange } from "./useChange";

const empty = { identifyingDetails: "", claimantName: "", contact: "" };

export function useClaimForm(item: Item, onDone: (claimed: Claimed) => void) {
  const user = useSession((s) => s.user);
  const remember = useGuest((s) => s.remember);
  const key = useRef(newKey()); // the same for every try, so a retry never claims twice
  const [text, setText] = useState(empty);
  const [errors, setErrors] = useState<Errors>({});

  // The claimant's own post about losing this kind of thing. It closes by itself when the claim is approved.
  const posts = useMyPosts().data?.filter((i) => i.reportType === "LOST" && i.status === "OPEN" && i.category === item.category) ?? [];
  const [picked, setPicked] = useState<string | null>(); // undefined = not touched
  const lostReference = picked === undefined ? (posts.length === 1 ? posts[0]!.details!.reference : null) : picked;

  const send = useChange(
    () =>
      sendClaim(item.id, {
        identifyingDetails: text.identifyingDetails.trim(), claimantName: user ? undefined : optional(text.claimantName), contact: user ? undefined : optional(text.contact),
        lostReference: lostReference ?? undefined, clientKey: key.current,
      }),
    (claimed) => {
      if (!user) remember("claims", claimed.reference);
      onDone(claimed);
    },
  );

  const submit = () => {
    const guest = user ? {} : guestProblems(text.claimantName, text.contact);
    const problems: Errors = { identifyingDetails: text.identifyingDetails.trim() ? undefined : "Say how we can tell it is yours", claimantName: guest.name, contact: guest.contact };
    setErrors(problems);
    if (Object.values(problems).some(Boolean)) haptic.problem();
    else send.mutate(undefined, { onError: (e) => e instanceof ApiError && setErrors(e.fieldErrors) });
  };

  return {
    user, text, errors, posts, lostReference, submit, setLost: setPicked, busy: send.isPending, problem: send.error,
    change: (field: keyof typeof empty) => (value: string) => {
      setText((t) => ({ ...t, [field]: value }));
      setErrors((e) => ({ ...e, [field]: undefined }));
      send.reset();
    },
  };
}
