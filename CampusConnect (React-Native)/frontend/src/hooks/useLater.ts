import { useEffect, useState } from "react";

/** The value once it stopped changing for a moment, so typing does not send a request for every letter. */
export function useLater<T>(value: T, ms = 350): T {
  const [later, setLater] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setLater(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return later;
}
