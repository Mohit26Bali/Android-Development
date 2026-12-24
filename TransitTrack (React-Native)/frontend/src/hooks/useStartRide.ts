import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { NetworkMapData } from "../models/map";
import { ApiError } from "../services/ApiError";
import { askForLocation, phonePositions, pretendPositions } from "../services/positions";
import { startSharing } from "../services/rideSharer";
import { getMap } from "../services/transit";

const refused = {
  denied: "Without your location there is nothing to share. You can try again whenever you like.",
  blocked: "Location is switched off for this app. Allow it in your phone's settings, under Apps.",
  off: "Location is switched off on this phone. Switch it on and try again.",
};

/** Asks for the location at the moment it is needed, then starts sharing. */
export function useStartRide(routeId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ untilStopId, pretend }: { untilStopId: number; pretend: boolean }) => {
      if (pretend) {
        const map = await client.fetchQuery<NetworkMapData>({ queryKey: ["map"], queryFn: getMap, staleTime: Infinity });
        const path = map.routes.find((r) => r.id === routeId)?.path;
        if (!path) throw new ApiError(409, "This route is not on the map, so it cannot be shared.");
        return startSharing(routeId, untilStopId, true, pretendPositions(path));
      }
      const answer = await askForLocation();
      if (answer !== "granted") throw new ApiError(403, refused[answer]);
      return startSharing(routeId, untilStopId, false, phonePositions);
    },
  });
}
