const MAX_CELLS = 60;
const STEPS = [1, 2, 5, 10, 20];

export interface Cells {
  /** How many seats one cell stands for. */
  unit: number;
  total: number;
  taken: number;
}

/** Small events get one cell for each seat. In larger ones a cell stands for several, and the rounding never hides the last free seat. */
export function cellsFor(capacity: number, seatsTaken: number): Cells {
  const unit = STEPS.find((s) => capacity / s <= MAX_CELLS) ?? Math.ceil(capacity / MAX_CELLS);
  const total = Math.ceil(capacity / unit);
  if (seatsTaken >= capacity) return { unit, total, taken: total };
  const taken = Math.round(seatsTaken / unit);
  return { unit, total, taken: Math.min(Math.max(taken, seatsTaken > 0 ? 1 : 0), total - 1) };
}

export const R = 10;
const W = Math.sqrt(3) * R;

/** The centre of a cell. Every second row is moved half a cell. */
export const centre = (i: number, columns: number) => {
  const row = Math.floor(i / columns);
  return { x: W / 2 + (i % columns) * W + (row % 2) * (W / 2), y: R + row * R * 1.5 };
};
export const sizeOf = (total: number, columns: number) => {
  const rows = Math.ceil(total / columns);
  return { width: Math.min(total, columns) * W + (rows > 1 ? W / 2 : 0), height: 2 * R + (rows - 1) * R * 1.5 };
};

/** A six-sided cell standing on its point. */
export const hexagon = (x: number, y: number, r: number) =>
  Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 180) * (60 * k - 90);
    return `${(x + r * Math.cos(a)).toFixed(2)},${(y + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
