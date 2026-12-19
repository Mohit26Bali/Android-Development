import type { OrderStatus } from "../types/order";

// One colour for each stage of an order, used by the order screens
export function statusColor(status: OrderStatus): string {
  switch (status) {
    case "PLACED":
      return "#1565c0";
    case "CONFIRMED":
      return "#00897b";
    case "SHIPPED":
      return "#ef6c00";
    case "DELIVERED":
      return "#2e7d32";
    case "CANCELLED":
      return "#c62828";
    default:
      return "#616161";
  }
}

// "2026-12-18T10:00:00" -> a date and time in the phone's own style
export function formatOrderDate(date: string): string {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleString();
}
