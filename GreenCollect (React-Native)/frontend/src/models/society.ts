export interface Society {
  id: number;
  name: string;
  address: string;
  area: string;
  homes: number;
}

/** A day on which a collector visits a society anyway. */
export interface PickupDay {
  id: number;
  date: string;
  societyId: number;
  societyName: string;
  collectorName: string;
  capacity: number;
  placesLeft: number;
}

export interface Collector {
  id: number;
  name: string;
}

export interface MonthReport {
  society: Society;
  month: string;
  totalKg: number;
  materials: { categoryId: number; code: string; name: string; color: string; kg: number }[];
  pickups: number;
  notWeighed: number;
  homesTakingPart: number;
  recentMonths: { month: string; totalKg: number }[];
}
