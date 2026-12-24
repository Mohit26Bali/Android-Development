import { useState } from "react";

import type { CategoryCode, EventInfo } from "../models/event";
import { ApiError } from "../services/ApiError";
import { changeEvent, createEvent } from "../services/events";
import { addDays, dayOf, HOUR_MS, momentOf, readTime, timeOf, today } from "../utils/date";
import { haptic } from "../utils/haptics";
import type { Errors } from "../utils/person";
import { useChange } from "./useChange";

const LENGTHS = [1, 2, 3, 4, 8];

/** A new event, or an existing one to change. The end is asked as a length, so it can never be before the start. */
export function useEventForm(event: EventInfo | undefined, onDone: (event: EventInfo) => void) {
  const [text, setText] = useState({
    title: event?.title ?? "", venue: event?.venue ?? "", description: event?.description ?? "",
    time: event ? timeOf(event.startTime) : "18:00", capacity: event ? String(event.capacity) : "",
  });
  const [category, setCategory] = useState<CategoryCode | null>(event?.category ?? null);
  const [day, setDay] = useState(event ? dayOf(event.startTime) : addDays(today(), 7));
  const [length, setLength] = useState(event ? (Date.parse(event.endTime) - Date.parse(event.startTime)) / HOUR_MS : 2);
  const [errors, setErrors] = useState<Errors>({});

  const send = useChange(() => {
    const start = momentOf(day, readTime(text.time)!);
    const body = {
      title: text.title.trim(), venue: text.venue.trim(), description: text.description.trim() || undefined, category: category!,
      startTime: start.toISOString(), endTime: new Date(start.getTime() + length * HOUR_MS).toISOString(), capacity: Number(text.capacity),
    };
    return event ? changeEvent(event.id, body) : createEvent(body);
  }, onDone);

  const touch = (field: string) => {
    setErrors((e) => ({ ...e, [field]: undefined }));
    send.reset();
  };
  const seats = Number(text.capacity);
  return {
    text, category, day, length, errors, busy: send.isPending, problem: send.error,
    lengths: LENGTHS.includes(length) ? LENGTHS : [...LENGTHS, length].sort((a, b) => a - b),
    change: (field: keyof typeof text) => (value: string) => {
      setText((t) => ({ ...t, [field]: value }));
      touch(field === "time" ? "startTime" : field);
    },
    pickCategory: (c: CategoryCode) => (setCategory(c), touch("category")),
    pickDay: (d: string) => (setDay(d), touch("startTime")),
    pickLength: (h: number) => (setLength(h), touch("endTime")),
    submit: () => {
      const time = readTime(text.time);
      const problems: Errors = {
        title: text.title.trim() ? undefined : "Give the event a title",
        category: category ? undefined : "Choose a category",
        venue: text.venue.trim() ? undefined : "Say where it is",
        startTime: !time ? "Write the time like 18:30" : momentOf(day, time) > new Date() ? undefined : "Choose a start that is still ahead",
        capacity: Number.isInteger(seats) && seats >= 1 && seats <= 1000 ? undefined : "Enter 1 to 1000 seats",
      };
      setErrors(problems);
      if (Object.values(problems).some(Boolean)) haptic.problem();
      else send.mutate(undefined, { onError: (e) => e instanceof ApiError && setErrors(e.fieldErrors) });
    },
  };
}
