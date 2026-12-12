
class CartItem {
  final int id;
  final String productName;
  final double price;
  final int quantity;

  CartItem({
    required this.id,
    required this.productName,
    required this.price,
    required this.quantity,
  });

  // Convert JSON Map into a CartItem object
  static CartItem fromJson(Map<String, dynamic> json) {
    return CartItem(
      id: json['id'] as int,
      productName: json['productName'] as String,
      price: (json['price'] as num).toDouble(),
      quantity: json['quantity'] as int,
    );
  }

  // Convert CartItem object into a JSON-compatible Map
  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'productName': productName,
      'price': price,
      'quantity': quantity,
    };
  }

  // Calculate subtotal
  double getSubtotal() {
    return price * quantity;
  }

  // Create a modified copy of this object
  CartItem copyWith({
    int? quantity,
  }) {
    return CartItem(
      id: id,
      productName: productName,
      price: price,
      quantity: quantity ?? this.quantity,
    );
  }
}
