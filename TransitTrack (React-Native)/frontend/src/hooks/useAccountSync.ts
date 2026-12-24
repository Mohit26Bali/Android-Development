import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { getMe, saveMyCommute } from "../services/account";
import { useCommute } from "../state/commuteStore";
import { useSession } from "../state/sessionStore";

/** Keeps the saved stop the same on the phone and in the account. Used once, in App. */
export function useAccountSync() {
  const client = useQueryClient();
  const token = useSession((s) => s.token);
  const saved = useSession((s) => s.user?.commute);
  const { commute, ready, save } = useCommute();

  // A new sign-in, or the app was opened: get the newest account details
  useEffect(() => {
    client.removeQueries({ queryKey: ["myReports"] }); // never show the last person's reports
    if (token) getMe().then(useSession.getState().setUser).catch(() => {});
  }, [token, client]);

  useEffect(() => {
    if (!token || !ready || saved === undefined) return;
    if (!commute) {
      if (saved) save(saved); // a new phone: the stop comes back
    } else if (saved?.routeId !== commute.routeId || saved.stopId !== commute.stopId) {
      saveMyCommute(commute).then(useSession.getState().setUser).catch(() => {}); // tried again at the next start
    }
  }, [token, ready, commute, saved, save]);
}
