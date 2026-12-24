import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { CrowdLevel } from "../models/live";
import { sayCrowd } from "../services/transit";
import { deviceKey } from "../state/deviceStore";
import { haptic } from "../utils/haptics";

export function useCrowdAnswer(routeId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (level: CrowdLevel) => sayCrowd(routeId, level, deviceKey()),
    onSuccess: () => {
      haptic.success();
      void client.invalidateQueries({ queryKey: ["live", routeId] });
    },
    onError: () => haptic.problem(),
  });
}
