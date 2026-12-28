/**
 * useGalleryEditor.ts: the administrator's gallery tools: the extra pictures, adding one (library or camera) and deleting one.
 *
 * Layer:   hook
 * Uses:    useAsyncData, services/galleryService, services/photoPicker, utils/photoUpload
 * Used by: FacilityEditScreen (through GalleryEditor)
 * Why:     like the main photo, a picture is saved the moment it is chosen. The server allows 8 extras and says so in words;
 *          that, or a bad file, is kept in `error`.
 */
import { useRef, useState } from "react";

import { errorMessage } from "../services/ApiError";
import { addGalleryPhoto, deleteGalleryPhoto, getGallery } from "../services/galleryService";
import { PickResult, chooseFromLibrary, takePhoto } from "../services/photoPicker";
import { toPhotoPart } from "../utils/photoUpload";
import { useAsyncData } from "./useAsyncData";

export function useGalleryEditor(facilityId: number | null) {
  const list = useAsyncData(() => (facilityId === null ? Promise.resolve([]) : getGallery(facilityId)), [facilityId]);
  const [busyId, setBusyId] = useState<number | "adding" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const extras = (list.data ?? []).filter((p) => !p.cover);

  async function run(id: number | "adding", action: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setBusyId(id);
    setError(null);
    try {
      await action();
      await list.refresh();
    } catch (e) {
      setError(e instanceof Error && !("status" in e) ? e.message : errorMessage(e));
    } finally {
      busy.current = false;
      setBusyId(null);
    }
  }

  function add(pick: () => Promise<PickResult>) {
    if (facilityId === null) return;
    void run("adding", async () => {
      const picked = await pick();
      if (picked === null) return;
      if ("message" in picked) throw new Error(picked.message);
      await addGalleryPhoto(facilityId, toPhotoPart(picked.photo));
    });
  }

  return {
    extras,
    busyId,
    error,
    choose: () => add(chooseFromLibrary),
    take: () => add(takePhoto),
    remove: (photoId: number) => facilityId !== null && void run(photoId, () => deleteGalleryPhoto(facilityId, photoId)),
  };
}
