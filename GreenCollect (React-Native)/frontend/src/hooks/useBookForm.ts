import { useMemo, useRef, useState } from "react";

import type { BaleLayer } from "../components/bale/layers";
import type { Place } from "../models/live";
import type { Booked, Category, NewPickup, Repeat, Unit } from "../models/pickup";
import { ApiError } from "../services/ApiError";
import { bookPickup } from "../services/pickups";
import { useGuest } from "../state/guestStore";
import { useSession } from "../state/sessionStore";
import { num } from "../utils/amount";
import { addDays, today } from "../utils/date";
import { haptic } from "../utils/haptics";
import { newKey } from "../utils/newKey";
import { useChange } from "./useChange";

type Errors = Partial<Record<string, string>>;
const MAX_EACH = 200;

/** Everything behind the booking screen: the amounts, the fields, checking and sending. */
export function useBookForm(categories: Category[], first: number | undefined, onBooked: (booked: Booked) => void) {
  const user = useSession((s) => s.user);
  const remember = useGuest((s) => s.remember);
  const key = useRef(newKey()); // the same for every try, so a retry never books twice
  const [amounts, setAmounts] = useState<Record<number, number>>(first === undefined ? {} : { [first]: 1 });
  const [unit, setUnit] = useState<Unit>("BAGS");
  const [date, setDate] = useState(addDays(today(), 1));
  const [repeat, setRepeat] = useState<Repeat>("NONE");
  const [text, setText] = useState({
    requesterName: "",
    contact: "",
    address: user?.society ? `${user.home}, ${user.society.name}` : "",
    area: user?.society?.area ?? "",
    instructions: "",
  });
  const [place, setPlace] = useState<Place | null>(null);
  const [errors, setErrors] = useState<Errors>({});

  // The server puts these homes on the map by itself
  const society = user?.society && text.address.toLowerCase().includes(user.society.name.toLowerCase()) ? user.society.name : null;

  const layers = useMemo<BaleLayer[]>(
    () => categories.filter((c) => amounts[c.id]).map((c) => ({ code: c.code, name: c.name, color: c.color, amount: amounts[c.id]!, value: num(amounts[c.id]!) })),
    [categories, amounts],
  );
  const total = layers.reduce((n, l) => n + l.amount, 0);

  const send = useChange(bookPickup, (booked) => {
    if (!user) remember(booked.reference);
    onBooked(booked);
  });
  const clear = (...fields: string[]) => {
    setErrors((e) => ({ ...e, ...Object.fromEntries(fields.map((f) => [f, undefined])) }));
    send.reset();
  };

  const submit = () => {
    const found: Errors = {
      items: total > 0 ? undefined : "Tap what you want to give away",
      address: text.address.trim() ? undefined : "Enter the address",
      area: text.area.trim() ? undefined : "Enter the area",
      requesterName: user || text.requesterName.trim() ? undefined : "Enter your name",
      contact: user || /^\+?[0-9 -]{7,18}$/.test(text.contact.trim()) ? undefined : "Enter a phone number for the collector",
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      haptic.problem();
      return;
    }
    const optional = (value: string) => value.trim() || undefined;
    const pickup: NewPickup = {
      requesterName: optional(text.requesterName), contact: optional(text.contact), instructions: optional(text.instructions),
      address: text.address.trim(), area: text.area.trim(), preferredDate: date, estimatedQuantity: total, quantityUnit: unit,
      items: categories.filter((c) => amounts[c.id]).map((c) => ({ categoryId: c.id, quantity: amounts[c.id]! })),
      ...place, repeatEvery: repeat, clientKey: key.current,
    };
    send.mutate(pickup, { onError: (e) => e instanceof ApiError && setErrors(e.fieldErrors) });
  };

  return {
    user, layers, total, unit, date, repeat, text, errors, amounts, place, setPlace, society, busy: send.isPending, problem: send.error, submit,
    add: (id: number, by: number) => {
      haptic.choose();
      setAmounts((a) => ({ ...a, [id]: Math.min(MAX_EACH, Math.max(0, (a[id] ?? 0) + by)) }));
      clear("items");
    },
    setUnit: (u: Unit) => { setUnit(u); clear(); },
    setDate: (d: string) => { setDate(d); clear("preferredDate"); },
    setRepeat: (r: Repeat) => { setRepeat(r); clear("repeatEvery"); },
    change: (field: keyof typeof text) => (value: string) => { setText((t) => ({ ...t, [field]: value })); clear(field); },
  };
}
