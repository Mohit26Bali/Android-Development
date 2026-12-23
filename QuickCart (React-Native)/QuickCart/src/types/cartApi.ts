export type CartItemResponse = {
  itemId: number;
  productId: number;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
};

export type CartResponse = {
  cartId: number;
  items: CartItemResponse[];
  totalAmount: number;
  totalItems: number;
  // Set while an online order is waiting for payment: the cart is locked
  unpaidOrderId?: number | null;
};

export type AddCartItemRequest = {
  productId: number;
  quantity: number;
};

export type UpdateCartItemRequest = {
  quantity: number;
};
