import { useMutation, useQueryClient } from "@tanstack/react-query";

import { haptic } from "../utils/haptics";

/** Sends one change to the server, then lets every screen ask again. The buzz says how it went. */
export function useChange<In, Out>(send: (input: In) => Promise<Out>, onDone?: (out: Out, input: In) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: (out, input) => {
      haptic.success();
      void client.invalidateQueries();
      onDone?.(out, input);
    },
    onError: () => haptic.problem(),
  });
}
