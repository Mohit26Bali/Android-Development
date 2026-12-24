// The donor's chosen photo for a new donation: pick from the camera or the library, change it, remove it.
import { useCallback, useRef, useState } from "react";

import { chooseFromLibrary, PickResult, takePhoto } from "../services/photoPicker";
import { PickedPhoto } from "../utils/photoUpload";

export function usePhotoPicker() {
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const opening = useRef(false);

  // One picker at a time: a second tap while the camera is opening is ignored
  const open = useCallback(async (source: () => Promise<PickResult>) => {
    if (opening.current) return;
    opening.current = true;
    setMessage(null);
    try {
      const result = await source();
      if (result && "photo" in result) setPhoto(result.photo);
      else if (result) setMessage(result.message);
    } finally {
      opening.current = false;
    }
  }, []);

  return {
    photo,
    message,
    fromCamera: () => open(takePhoto),
    fromLibrary: () => open(chooseFromLibrary),
    remove: () => {
      setPhoto(null);
      setMessage(null);
    },
    clear: () => setPhoto(null),
  };
}
