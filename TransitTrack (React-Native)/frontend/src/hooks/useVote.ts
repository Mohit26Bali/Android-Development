import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { Report } from "../models/report";
import { voteOnReport } from "../services/reports";
import { deviceKey, useDevice } from "../state/deviceStore";
import { haptic } from "../utils/haptics";

/** "Still true" or "over" on someone's report. Voting the other way later changes the vote. */
export function useVote(report: Report) {
  const client = useQueryClient();
  const mine = useDevice((d) => d.votes[report.id]);
  const mutation = useMutation({
    mutationFn: (stillTrue: boolean) => voteOnReport(report.id, stillTrue, deviceKey()),
    onSuccess: (_, stillTrue) => {
      haptic.choose();
      useDevice.getState().setVote(report.id, stillTrue);
    },
    onError: () => haptic.problem(),
    // Also after an error: the alert may have ended in the meantime
    onSettled: () => {
      for (const key of ["reports", "report", "live", "routes"]) void client.invalidateQueries({ queryKey: [key] });
    },
  });
  return { mine, vote: mutation.mutate, busy: mutation.isPending, error: mutation.error };
}
