import { Linking } from "react-native";

export type Errors = Partial<Record<string, string>>;

export const optional = (text: string) => text.trim() || undefined;
export const isPhone = (text: string) => /^\+?[0-9 -]{7,18}$/.test(text.trim());

/** What a guest fills in instead of having an account. */
export const guestProblems = (name: string, contact: string): { name?: string; contact?: string } => ({
  name: name.trim() ? undefined : "Enter your name",
  contact: isPhone(contact) ? undefined : "Enter a phone number for the desk",
});

export const call = (phone: string) => void Linking.openURL(`tel:${phone.replace(/[^+0-9]/g, "")}`).catch(() => {});
