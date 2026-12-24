import type { Pickup } from "../../models/pickup";
import { num } from "../../utils/amount";
import { layersOf } from "./layers";
import { Scale } from "./Scale";

/** A saved pickup on the scale. */
export function PickupScale({ pickup: p, height = 190, press }: { pickup: Pickup; height?: number; press?: boolean }) {
  const weighed = p.totalKg !== null;
  const never = !weighed && p.status === "COLLECTED";
  return (
    <Scale
      layers={layersOf(p)}
      weighed={weighed}
      height={height}
      press={press}
      reading={never ? "--" : num(p.totalKg ?? p.estimatedQuantity)}
      unit={weighed || p.quantityUnit === "KG" ? "kg" : p.estimatedQuantity === 1 ? "bag" : "bags"}
      caption={weighed ? "Weighed" : never ? "Collected without weighing" : "Estimate until weighed"}
    />
  );
}
