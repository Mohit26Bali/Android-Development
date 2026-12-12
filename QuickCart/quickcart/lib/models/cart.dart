// The cart as the backend returns it from /api/cart
class CartItem {
  final int itemId; // the cart line: used to update or remove it
  final int productId; // the product: used to add it
  final String productName;
  final double unitPrice;
  final int quantity;
  final double subtotal;

  CartItem({
    required this.itemId,
    required this.productId,
    required this.productName,
    required this.unitPrice,
    required this.quantity,
    required this.subtotal,
  });

  factory CartItem.fromJson(Map<String, dynamic> json) {
    return CartItem(
      itemId: (json['itemId'] as num).toInt(),
      productId: (json['productId'] as num).toInt(),
      productName: json['productName'] as String,
      unitPrice: (json['unitPrice'] as num).toDouble(),
      quantity: (json['quantity'] as num).toInt(),
      subtotal: (json['subtotal'] as num).toDouble(),
    );
  }
}

class Cart {
  final int cartId;
  final List<CartItem> items;
  final double totalAmount;
  final int totalItems;

  Cart({
    required this.cartId,
    required this.items,
    required this.totalAmount,
    required this.totalItems,
  });

  factory Cart.fromJson(Map<String, dynamic> json) {
    return Cart(
      cartId: (json['cartId'] as num).toInt(),
      items: (json['items'] as List<dynamic>)
          .map((item) => CartItem.fromJson(item as Map<String, dynamic>))
          .toList(),
      totalAmount: (json['totalAmount'] as num).toDouble(),
      totalItems: (json['totalItems'] as num).toInt(),
    );
  }
}
