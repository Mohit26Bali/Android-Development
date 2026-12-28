/**
 * photoUpload.ts: turns a picture chosen on the phone into what is uploaded: its raw bytes and its type.
 *
 * Layer:   util (pure functions: no React, no network, so they can be tested)
 * Uses:    utils/base64
 * Used by: services/photoPicker.ts (the PickedPhoto shape), useFacilityPhoto (toPhotoPart), adminService (PhotoPart)
 * Why:     the backend takes a photo as the raw picture with its type in the Content-Type header (JPEG, PNG or WebP), and
 *          Expo's fetch cannot send a file by its address inside a form, so the bytes are sent directly. The backend looks
 *          at the bytes themselves to decide what the picture really is, so a wrong guess here is harmless: JPEG is the
 *          safe default, because a phone camera makes JPEG.
 */
import { decodeBase64 } from "./base64";

/** What the picker gives us (only the fields we use). */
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

/** The picture's type, from what the picker claimed, else from the file name, else JPEG. */
export function photoType(photo: PickedPhoto): PhotoType {
  const claimed = photo.mimeType?.toLowerCase() ?? "";
  if (claimed === "image/jpeg" || claimed === "image/png" || claimed === "image/webp") return claimed;
  return TYPE_BY_EXTENSION[extensionOf(photo.uri)] ?? "image/jpeg";
}

export function toPhotoPart(photo: PickedPhoto): PhotoPart {
  if (!photo.base64) throw new Error("The photo could not be read. Please choose it again.");
  return { bytes: decodeBase64(photo.base64), type: photoType(photo) };
}
