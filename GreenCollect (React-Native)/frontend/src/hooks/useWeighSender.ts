import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";

import { ApiError, messageOf } from "../services/ApiError";
import { weighPickup } from "../services/pickups";
import { useSession } from "../state/sessionStore";
import { useWeighQueue } from "../state/weighStore";

const RETRY_MS = 10_000;
let sending = false;

/** Sends weigh-ins done without a connection, as soon as the server answers again. Used once, in App. */
export function useWeighSender() {
  const client = useQueryClient();
  useEffect(() => {
    const send = async () => {
      const me = useSession.getState().user?.id;
      if (sending || me === undefined || AppState.currentState === "background") return;
      sending = true;
      try {
        for (const item of useWeighQueue.getState().queue) {
          if (item.problem || item.userId !== me) continue;
          try {
            await weighPickup(item.pickupId, item.weighIn);
            useWeighQueue.getState().remove(item.pickupId);
            void client.invalidateQueries();
          } catch (error) {
            // 401: signed out in the meantime; it is sent after the next sign-in
            if (!(error instanceof ApiError) || error.offline || error.status >= 500 || error.status === 401) return;
            useWeighQueue.getState().markProblem(item.pickupId, messageOf(error));
          }
        }
      } finally {
        sending = false;
      }
    };
    void send();
    const timer = setInterval(send, RETRY_MS);
    const appState = AppState.addEventListener("change", (state) => state === "active" && void send());
    return () => {
      clearInterval(timer);
      appState.remove();
    };
  }, [client]);
}
