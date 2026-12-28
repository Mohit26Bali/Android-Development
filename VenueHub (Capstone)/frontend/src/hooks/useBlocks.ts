/**
 * useBlocks.ts: the facilities to choose from, the blocks of the chosen one, and removing a block.
 *
 * Layer:   hook
 * Uses:    hooks/useAsyncData, services/facilityService (the facility list), services/adminService (blocks)
 * Used by: screens/BlockSlotsScreen
 * Why:     "Block slots" works on one facility at a time. The first facility is chosen for you so the screen is
 *          useful straight away. Removing a block asks the server and reloads the list, so what is shown is always
 *          what the server holds.
 */
import { useRef, useState } from "react";

import { errorMessage } from "../services/ApiError";
import { listBlocks, removeBlock } from "../services/adminService";
import { listFacilities } from "../services/facilityService";
import { useAsyncData } from "./useAsyncData";

export function useBlocks() {
  const facilities = useAsyncData(listFacilities, []);
  const [chosenId, setChosenId] = useState<number | null>(null);
  // Until the person chooses, the first facility is used.
  const facilityId = chosenId ?? facilities.data?.[0]?.id ?? null;

  const blocks = useAsyncData(() => (facilityId === null ? Promise.resolve([]) : listBlocks(facilityId)), [facilityId]);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const busy = useRef(false);

  async function remove(id: number) {
    if (busy.current) return;
    busy.current = true;
    setRemovingId(id);
    setRemoveError(null);
    try {
      await removeBlock(id);
    } catch (e) {
      setRemoveError(errorMessage(e));
    } finally {
      busy.current = false;
      setRemovingId(null);
      void blocks.refresh();
    }
  }

  return {
    facilities: facilities.data ?? [],
    facilitiesLoading: facilities.loading,
    facilitiesError: facilities.error,
    reloadFacilities: facilities.reload,
    facilityId,
    chooseFacility: setChosenId,
    blocks: blocks.data ?? [],
    blocksLoading: blocks.loading,
    blocksError: blocks.error,
    reloadBlocks: blocks.reload,
    remove,
    removingId,
    removeError,
    clearRemoveError: () => setRemoveError(null),
  };
}
