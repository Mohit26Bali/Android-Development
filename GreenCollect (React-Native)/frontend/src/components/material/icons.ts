import type { IconName } from "../common/Icon";

const icons: Record<string, IconName> = { PAPER: "newspaper-variant-outline", CARDBOARD: "package-variant", PLASTIC: "bottle-soda-outline", METAL: "silverware-fork-knife", GLASS: "bottle-wine-outline", EWASTE: "power-plug-outline" };
export const materialIcon = (code: string): IconName => icons[code] ?? "recycle";
