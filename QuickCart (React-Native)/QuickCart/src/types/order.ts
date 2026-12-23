export type OrderStatus =
  | "PENDING_PAYMENT" // online order that is not paid yet
  | "PAYMENT_FAILED"
  | "PLACED"
  | "CONFIRMED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type OrderItemResponse = {
  productId: number;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
};

export type OrderResponse = {
  orderId: number;
  customerName: string;
  customerEmail: string;
  orderDate: string;
  status: OrderStatus;
  totalAmount: number;
  items: OrderItemResponse[];

  // The delivery address, copied into the order when it was placed.
  // null on orders placed before addresses existed.
  recipientName?: string | null;
  deliveryPhone?: string | null;
  deliveryAddressLine1?: string | null;
  deliveryAddressLine2?: string | null;
  deliveryCity?: string | null;
  deliveryState?: string | null;
  deliveryPinCode?: string | null;
  deliveryAddressType?: "HOME" | "OFFICE" | "OTHER" | null;
};

export type PlaceOrderResponse = {
  message: string;
  order: OrderResponse;
};
