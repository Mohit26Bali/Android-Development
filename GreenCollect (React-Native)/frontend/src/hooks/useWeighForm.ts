import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import type { BaleLayer } from "../components/bale/layers";
import type { Category, Pickup } from "../models/pickup";
import { ApiError, messageOf } from "../services/ApiError";
import { weighPickup } from "../services/pickups";
import { useSession } from "../state/sessionStore";
import { useWeighQueue } from "../state/weighStore";
import { num } from "../utils/amount";
import { haptic } from "../utils/haptics";
import { newKey } from "../utils/newKey";

export type Key = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "." | "back";

/** The scale: one material at a time, typed on big keys. Without a connection the weights wait on the phone. */
export function useWeighForm(pickup: Pickup, categories: Category[], onDone: (how: "sent" | "waiting") => void) {
  const client = useQueryClient();
  const key = useRef(newKey());
  const [ids, setIds] = useState(pickup.items.map((i) => i.categoryId));
  const [typed, setTyped] = useState<Record<number, string>>({});
  const [current, setCurrent] = useState(ids[0]!);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const chosen = ids.map((id) => categories.find((c) => c.id === id)).filter((c): c is Category => !!c);
  const kilos = (id: number) => Number(typed[id] || 0);
  const total = ids.reduce((n, id) => n + kilos(id), 0);
  const layers: BaleLayer[] = chosen.filter((c) => kilos(c.id) > 0).map((c) => ({ code: c.code, name: c.name, color: c.color, amount: kilos(c.id), value: num(kilos(c.id)) }));
  const next = ids.find((id) => id !== current && !typed[id]);

  const missing = chosen.filter((c) => kilos(c.id) === 0).map((c) => c.name);

  const press = (k: Key) => {
    haptic.choose();
    setProblem(null);
    setTyped((t) => {
      const now = t[current] ?? "";
      const to = k === "back" ? now.slice(0, -1) : k === "." && now === "" ? "0." : now === "0" && k !== "." ? k : now + k;
      return /^\d{0,4}(\.\d{0,2})?$/.test(to) && Number(to) <= 2000 ? { ...t, [current]: to } : t;
    });
  };

  const finish = async () => {
    const weighIn = { weights: ids.map((id) => ({ categoryId: id, kg: kilos(id) })), clientKey: key.current };
    setBusy(true);
    try {
      const saved = await weighPickup(pickup.id, weighIn);
      const me = useSession.getState().user?.id;
      client.setQueryData(["pickup", pickup.id, me], saved);
      void client.invalidateQueries();
      haptic.success();
      onDone("sent");
    } catch (e) {
      const user = useSession.getState().user;
      if (e instanceof ApiError && e.offline && user) {
        useWeighQueue.getState().add({ pickupId: pickup.id, userId: user.id, name: pickup.details?.address ?? `Pickup ${pickup.id}`, totalKg: total, weighIn, problem: null });
        haptic.success();
        onDone("waiting");
      } else {
        haptic.problem();
        setProblem(messageOf(e));
      }
    } finally {
      setBusy(false);
    }
  };

  return {
    chosen, others: categories.filter((c) => !ids.includes(c.id)), current, setCurrent, typed, total, layers, missing, next, press, finish, busy, problem,
    addMaterial: (id: number) => { setIds((x) => [...x, id]); setCurrent(id); },
  };
}
