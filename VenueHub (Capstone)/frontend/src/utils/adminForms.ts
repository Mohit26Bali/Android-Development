/**
 * adminForms.ts: the administrator's facility and purpose forms: starting values, checks, and what is sent.
 *
 * Layer:   util (pure functions: no React, no network, so each one is easy to test)
 * Uses:    models/admin, models/facility, utils/money (rupees to paise), utils/validators (the FieldErrors shape)
 * Used by: useFacilityEditor, usePurposeEditor
 * Why:     the forms keep every number as the text typed, and turn it into numbers only here, after the checks pass.
 *          The sentences match the backend's, so a problem reads the same whichever side finds it. The server checks
 *          everything again; this only gives instant feedback.
 */
import { AdminPurpose, FacilityBody, FacilityValues, PurposeBody, PurposeValues } from "../models/admin";
import { FacilityResponse } from "../models/facility";
import { paiseToRupeesText, rupeesToPaise } from "./money";
import { FieldErrors, pickFields } from "./validators";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const isWhole = (text: string) => /^\d{1,3}$/.test(text.trim());

// --- Facility -------------------------------------------------------------------------------
export const EMPTY_FACILITY: FacilityValues = {
  name: "", type: "ROOM", description: "", location: "", capacity: "10", maxHours: "2", price: "0", rules: "",
  openingTime: "09:00", closingTime: "18:00", active: true,
};

export function facilityToValues(f: FacilityResponse): FacilityValues {
  return {
    name: f.name, type: f.type, description: f.description, location: f.location, capacity: String(f.capacity),
    maxHours: String(f.maxHours), price: paiseToRupeesText(f.pricePerHourPaise), rules: f.rules,
    openingTime: f.openingTime.slice(0, 5), closingTime: f.closingTime.slice(0, 5), active: f.active,
  };
}

function textProblem(text: string, label: string, max: number): string | undefined {
  if (text.trim().length === 0) return `${label} is required`;
  if (text.trim().length > max) return `${label} is too long`;
  return undefined;
}

/** `slotMinutes` is the server's slot length: opening hours must fit at least one slot. */
export function validateFacility(v: FacilityValues, slotMinutes: number = 60): FieldErrors<keyof FacilityValues> {
  const e: FieldErrors<keyof FacilityValues> = {};
  e.name = textProblem(v.name, "Name", 100);
  e.description = textProblem(v.description, "Description", 500);
  e.location = textProblem(v.location, "Location", 150);
  e.rules = textProblem(v.rules, "Rules", 500);
  if (!isWhole(v.capacity) || Number(v.capacity) < 1) e.capacity = "Capacity must be at least 1";
  if (!isWhole(v.maxHours) || Number(v.maxHours) < 1 || Number(v.maxHours) > 12) e.maxHours = "Longest booking must be 1 to 12 hours";
  const paise = rupeesToPaise(v.price);
  if (paise === null) e.price = "Enter a price in rupees, such as 300 (0 for free)";
  else if (paise > 10_000_000) e.price = "Price per hour is too high";
  if (!TIME.test(v.openingTime)) e.openingTime = "Use 24-hour time, such as 09:00";
  if (!TIME.test(v.closingTime)) e.closingTime = "Use 24-hour time, such as 18:00";
  if (!e.openingTime && !e.closingTime) {
    const span = toMinutes(v.closingTime) - toMinutes(v.openingTime);
    if (span <= 0) e.closingTime = "Closing time must be after opening time";
    else if (span < slotMinutes) e.closingTime = `Opening hours must fit at least one ${slotMinutes}-minute slot`;
  }
  for (const key of Object.keys(e) as (keyof FacilityValues)[]) if (e[key] === undefined) delete e[key];
  return e;
}

/** Only call after validateFacility found nothing: it turns the typed text into the numbers the server takes. */
export function facilityBody(v: FacilityValues): FacilityBody {
  return {
    name: v.name.trim(), type: v.type, description: v.description.trim(), location: v.location.trim(),
    capacity: Number(v.capacity), maxHours: Number(v.maxHours), pricePerHourPaise: rupeesToPaise(v.price) ?? 0,
    rules: v.rules.trim(), openingTime: v.openingTime, closingTime: v.closingTime, active: v.active,
  };
}

/** The server's sentences for each field, keyed by OUR field names (its price field is called pricePerHourPaise). */
export function facilityFieldErrors(fe: Record<string, string>): FieldErrors<keyof FacilityValues> {
  const picked = pickFields(fe, ["name", "type", "description", "location", "capacity", "maxHours", "rules", "openingTime", "closingTime"] as const);
  return fe.pricePerHourPaise ? { ...picked, price: fe.pricePerHourPaise } : picked;
}

// --- Purpose --------------------------------------------------------------------------------
export const EMPTY_PURPOSE: PurposeValues = { name: "", facilityType: null, maxHours: "2", active: true };

export function purposeToValues(p: AdminPurpose): PurposeValues {
  return { name: p.name, facilityType: p.facilityType, maxHours: String(p.maxHours), active: p.active };
}

export function validatePurpose(v: PurposeValues): FieldErrors<keyof PurposeValues> {
  const e: FieldErrors<keyof PurposeValues> = {};
  const name = textProblem(v.name, "Name", 60);
  if (name) e.name = name;
  if (!isWhole(v.maxHours) || Number(v.maxHours) < 1 || Number(v.maxHours) > 12) e.maxHours = "Longest booking must be 1 to 12 hours";
  return e;
}

export function purposeBody(v: PurposeValues): PurposeBody {
  return { name: v.name.trim(), facilityType: v.facilityType, maxHours: Number(v.maxHours), active: v.active };
}

export const purposeFieldErrors = (fe: Record<string, string>) => pickFields(fe, ["name", "maxHours"] as const);
