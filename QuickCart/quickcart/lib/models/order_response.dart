class PlaceOrderResponse {
  final String message;
  final OrderResponse order;

  const PlaceOrderResponse({required this.message, required this.order});

  factory PlaceOrderResponse.fromJson(Map<String, dynamic> json) {
    return PlaceOrderResponse(
      message: json['message'] as String,
      order: OrderResponse.fromJson(json['order'] as Map<String, dynamic>),
    );
  }
}

class OrderResponse {
  final int orderId;
  final String customerName;
  final String customerEmail;
  final DateTime orderDate;
  final String status;
  final double totalAmount;
  final List<OrderItemResponse> items;

  const OrderResponse({
    required this.orderId,
    required this.customerName,
    required this.customerEmail,
    required this.orderDate,
    required this.status,
    required this.totalAmount,
    required this.items,
  });

  factory OrderResponse.fromJson(Map<String, dynamic> json) {
    return OrderResponse(
      orderId: (json['orderId'] as num).toInt(),
      customerName: json['customerName'] as String,
      customerEmail: json['customerEmail'] as String,
      orderDate: DateTime.parse(json['orderDate'] as String),
      status: json['status'] as String,
      totalAmount: (json['totalAmount'] as num).toDouble(),
      items: (json['items'] as List<dynamic>)
          .map(
            (item) => OrderItemResponse.fromJson(item as Map<String, dynamic>),
          )
          .toList(),
    );
  }
}

class OrderItemResponse {
  final int productId;
  final String productName;
  final double unitPrice;
  final int quantity;
  final double subtotal;

  const OrderItemResponse({
    required this.productId,
    required this.productName,
    required this.unitPrice,
    required this.quantity,
    required this.subtotal,
  });

  factory OrderItemResponse.fromJson(Map<String, dynamic> json) {
    return OrderItemResponse(
      productId: (json['productId'] as num).toInt(),
      productName: json['productName'] as String,
      unitPrice: (json['unitPrice'] as num).toDouble(),
      quantity: (json['quantity'] as num).toInt(),
      subtotal: (json['subtotal'] as num).toDouble(),
    );
  }
}
