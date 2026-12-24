import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";

import { ApiError, messageOf } from "../services/ApiError";
import { createReport } from "../services/reports";
import { useOutbox } from "../state/outboxStore";

const RETRY_MS = 15_000;
let sending = false;

/** Sends reports written offline, as soon as the server answers again. Used once, in App. */
export function useOutboxSender() {
  const client = useQueryClient();
  useEffect(() => {
    const send = async () => {
      if (sending || AppState.currentState === "background") return;
      sending = true;
      try {
        // Oldest first
        for (const item of [...useOutbox.getState().queue].reverse()) {
          if (item.problem) continue;
          try {
            await createReport(item.report);
            useOutbox.getState().remove(item.report.clientKey);
            void client.invalidateQueries({ queryKey: ["reports"] });
          } catch (error) {
            if (!(error instanceof ApiError) || error.offline || error.status >= 500) return; // try again later
            useOutbox.getState().markProblem(item.report.clientKey, messageOf(error));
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
