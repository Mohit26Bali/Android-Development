import { Linking } from "react-native";

export type Errors = Partial<Record<string, string>>;

export const isContact = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim()) || (/^\+?[0-9 ()-]{7,20}$/.test(text.trim()) && text.replace(/\D/g, "").length >= 7);

/** Opens the mail app or the phone app, whichever fits. */
export const reach = (contact: string) =>
  void Linking.openURL(contact.includes("@") ? `mailto:${contact}` : `tel:${contact.replace(/[^+0-9]/g, "")}`).catch(() => {});
