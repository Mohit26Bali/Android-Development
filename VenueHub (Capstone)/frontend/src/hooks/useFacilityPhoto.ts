/**
 * useFacilityPhoto.ts: picks a photo (library or camera) and uploads it as a facility's picture.
 *
 * Layer:   hook
 * Uses:    services/photoPicker (the phone), services/adminService (the upload), services/facilityService (the address),
 *          utils/photoUpload (picture to bytes)
 * Used by: screens/FacilityEditScreen
 * Why:     the photo is saved straight away, as soon as it is chosen, so the administrator sees the result at once and
 *          does not have to remember a second "save". `uploading` is true meanwhile (a second tap does nothing). The
 *          server checks the real file type and the 5 MB limit; if it refuses, its sentence is shown. After an upload the
 *          address gets a changing "?v=" tail: the server serves the photo at the same address every time, and without it
 *          the phone would keep showing the old picture from its cache.
 */
import { useEffect, useRef, useState } from "react";

import { errorMessage } from "../services/ApiError";
import { uploadFacilityPhoto } from "../services/adminService";
import { facilityPhotoUri } from "../services/facilityService";
import { PickResult, chooseFromLibrary, takePhoto } from "../services/photoPicker";
import { toPhotoPart } from "../utils/photoUpload";

export function useFacilityPhoto(facilityId: number | null, loadedUri: string | null) {
  const [photoUri, setPhotoUri] = useState<string | null>(loadedUri);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const busy = useRef(false);

  // The facility is loaded after the screen opens: show its current photo as soon as it arrives.
  useEffect(() => setPhotoUri(loadedUri), [loadedUri]);

  async function run(pick: () => Promise<PickResult>) {
    if (busy.current || facilityId === null) return;
    busy.current = true;
    setError(null);
    setSaved(false);
    try {
      const picked = await pick();
      if (picked === null) return; // backed out
      if ("message" in picked) {
        setError(picked.message);
        return;
      }
      setUploading(true);
      const updated = await uploadFacilityPhoto(facilityId, toPhotoPart(picked.photo));
      const uri = facilityPhotoUri(updated.photoUrl);
      setPhotoUri(uri ? `${uri}?v=${Date.now()}` : null);
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error && !("status" in e) ? e.message : errorMessage(e));
    } finally {
      busy.current = false;
      setUploading(false);
    }
  }

  return { photoUri, uploading, error, saved, choose: () => run(chooseFromLibrary), take: () => run(takePhoto) };
}
