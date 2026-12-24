import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";

import type { Category, CategoryCode, Reported, ReportType } from "../models/item";
import { ApiError } from "../services/ApiError";
import { getDraftMatches, report, sendPhoto } from "../services/items";
import type { Photo } from "../services/photo";
import { useGuest } from "../state/guestStore";
import { useSession } from "../state/sessionStore";
import { today } from "../utils/date";
import { haptic } from "../utils/haptics";
import { newKey } from "../utils/newKey";
import { guestProblems, optional, type Errors } from "../utils/person";
import { useChange } from "./useChange";
import { useLater } from "./useLater";

const empty = { itemName: "", description: "", question: "", privateDetail: "", reporterName: "", contact: "" };

/** Everything behind the report screen: the fields, checking, sending, and looking for matches while typing. */
export function useReportForm(first: { type?: ReportType; category?: CategoryCode }, categories: Category[], onDone: (r: Reported, photoFailed: boolean) => void) {
  const user = useSession((s) => s.user);
  const remember = useGuest((s) => s.remember);
  const key = useRef(newKey()); // the same for every try, so a retry never posts twice
  const [type, setType] = useState<ReportType>(first.type ?? "LOST");
  const [category, setCategory] = useState(first.category);
  const [locationId, setLocation] = useState<number>();
  const [date, setDate] = useState(today());
  const [text, setText] = useState(empty);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const chosen = categories.find((c) => c.code === category);
  const found = type === "FOUND";

  const itemName = useLater(text.itemName.trim());
  const description = useLater(text.description.trim());
  const matches = useQuery({
    queryKey: ["draft", type, category, locationId, date, itemName, description],
    queryFn: () => getDraftMatches({ type, category: category!, locationId: locationId!, eventDate: date, itemName, description }),
    enabled: category !== undefined && locationId !== undefined,
    placeholderData: keepPreviousData,
  });

  const send = useChange(
    async () => {
      const reported = await report({
        reportType: type, itemName: text.itemName.trim(), category: category!, description: optional(text.description), locationId: locationId!, eventDate: date,
        question: found ? optional(text.question) : undefined, privateDetail: found ? optional(text.privateDetail) : undefined,
        reporterName: user ? undefined : optional(text.reporterName), contact: user ? undefined : optional(text.contact), clientKey: key.current,
      });
      if (!user) remember("items", reported.reference); // before the photo: the post exists from here on
      let photoFailed = false;
      if (found && photo) await sendPhoto(reported.item.id, photo.jpeg, user ? undefined : reported.reference).catch(() => (photoFailed = true));
      return { reported, photoFailed };
    },
    ({ reported, photoFailed }) => onDone(reported, photoFailed),
  );
  const clear = (field: string) => {
    setErrors((e) => ({ ...e, [field]: undefined }));
    send.reset();
  };

  const submit = () => {
    const guest = user ? {} : guestProblems(text.reporterName, text.contact);
    const problems: Errors = {
      category: category ? undefined : "Choose what it is",
      itemName: text.itemName.trim() ? undefined : "Give it a short name",
      locationId: locationId ? undefined : "Choose a place",
      reporterName: guest.name,
      contact: guest.contact,
    };
    setErrors(problems);
    if (Object.values(problems).some(Boolean)) haptic.problem();
    else send.mutate(undefined, { onError: (e) => e instanceof ApiError && setErrors(e.fieldErrors) });
  };

  return {
    user, type, found, category, chosen, locationId, date, text, photo, errors, submit, setPhoto,
    matches: category && locationId ? (matches.data ?? []) : [],
    busy: send.isPending, problem: send.error,
    setType: (t: ReportType) => { setType(t); clear("reportType"); },
    setCategory: (c: CategoryCode) => { setCategory(c); clear("category"); },
    setLocation: (l: number) => { setLocation(l); clear("locationId"); },
    setDate: (d: string) => { setDate(d); clear("eventDate"); },
    change: (field: keyof typeof empty) => (value: string) => { setText((t) => ({ ...t, [field]: value })); clear(field); },
  };
}
