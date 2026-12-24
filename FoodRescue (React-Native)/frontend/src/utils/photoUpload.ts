// Turns a picture chosen on the phone into what we upload: its raw bytes and its type. No React code here, so it can be tested.
// (Expo's fetch cannot upload a file by its address inside a form, so the bytes are sent directly.)
import { decodeBase64 } from "./base64";

// What the picker gives us (only the fields we use).
export interface PickedPhoto {
  uri: string;
  mimeType?: string | null;
  base64?: string | null;
}

export interface PhotoPart {
  bytes: Uint8Array;
  type: "image/jpeg" | "image/png" | "image/webp";
}

type PhotoType = PhotoPart["type"];
const TYPE_BY_EXTENSION: Record<string, PhotoType> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

function extensionOf(uri: string): string {
  const clean = uri.split("?")[0].split("#")[0];
  const dot = clean.lastIndexOf(".");
  return dot >= 0 ? clean.slice(dot + 1).toLowerCase() : "";
}

// The backend looks at the bytes themselves, so a wrong guess here is harmless. JPEG is the safe default (the camera makes JPEG).
export function photoType(photo: PickedPhoto): PhotoType {
  const claimed = photo.mimeType?.toLowerCase() ?? "";
  if (claimed === "image/jpeg" || claimed === "image/png" || claimed === "image/webp") return claimed;
  return TYPE_BY_EXTENSION[extensionOf(photo.uri)] ?? "image/jpeg";
}

export function toPhotoPart(photo: PickedPhoto): PhotoPart {
  if (!photo.base64) throw new Error("The photo could not be read. Please choose it again.");
  return { bytes: decodeBase64(photo.base64), type: photoType(photo) };
}
