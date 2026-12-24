import { useEffect, useState } from "react";

import { photoUrl } from "../services/items";
import { useSession } from "../state/sessionStore";

/** Pictures in a browser cannot carry a sign-in, so the photo is fetched first. */
export function usePhotoSource(id: number) {
  const token = useSession((s) => s.token);
  const [uri, setUri] = useState<string>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let url: string | undefined;
    let gone = false;
    fetch(photoUrl(id), { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((blob) => {
        if (!gone) setUri((url = URL.createObjectURL(blob)));
      })
      .catch(() => setFailed(true));
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, token]);
  return { source: uri ? { uri } : null, failed };
}
