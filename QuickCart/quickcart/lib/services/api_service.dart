import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config/api_config.dart';
import '../models/cart.dart';
import '../models/order_response.dart';
import '../models/product.dart';
import 'token_storage.dart';

// An error carrying the server's own message, such as "Insufficient stock..."
class ApiError implements Exception {
  final String message;

  ApiError(this.message);

  @override
  String toString() => message;
}

class ApiService {
  static const String baseUrl = apiBaseUrl;

  final TokenStorage _tokenStorage = TokenStorage();

  // Headers for every request, with the JWT of the logged-in user
  Future<Map<String, String>> _headers() async {
    final token = await _tokenStorage.getToken();

    return {
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
  }

  Future<List<Product>> fetchProducts() async {
    final url = Uri.parse('$baseUrl/products');

    try {
      final response = await http
          .get(url, headers: await _headers())
          .timeout(const Duration(seconds: 15));

      if (response.statusCode == 200) {
        final List<dynamic> decodedData = jsonDecode(response.body);

        return decodedData
            .map((item) => Product.fromJson(item as Map<String, dynamic>))
            .toList();
      } else {
        throw Exception(
          'Failed to load products. '
          'HTTP Status: ${response.statusCode}',
        );
      }
    } catch (e) {
      throw Exception('API Error: $e');
    }
  }

  // CREATE product - ADMIN only
  Future<void> addProduct({
    required String name,
    required double price,
    required String category,
    required String description,
    required int stockQuantity,
    List<String> features = const [],
  }) async {
    final url = Uri.parse('$baseUrl/products');
    final requestBody = <String, dynamic>{
      'name': name,
      'price': price,
      'category': category,
      'description': description,
      'stockQuantity': stockQuantity,
      if (features.isNotEmpty) 'features': features,
    };

    final response = await http
        .post(url, headers: await _headers(), body: jsonEncode(requestBody))
        .timeout(const Duration(seconds: 15));

    if (response.statusCode != 201) {
      throw Exception(
        'Unable to add product. HTTP Status: ${response.statusCode}, '
        'Response: ${response.body}',
      );
    }
  }

  // PUT replaces the whole product, so every field must be sent

  // UPDATE product - ADMIN only
  Future<void> updateProduct({
    required int id,
    required String name,
    required double price,
    required String category,
    required String description,
    required int stockQuantity,
    List<String> features = const [],
  }) async {
    final url = Uri.parse('$baseUrl/products/$id');

    final response = await http
        .put(
          url,
          headers: await _headers(),
          body: jsonEncode({
            'name': name,
            'price': price,
            'category': category,
            'description': description,
            'features': features,
            'stockQuantity': stockQuantity,
          }),
        )
        .timeout(const Duration(seconds: 15));

    if (response.statusCode != 200) {
      throw Exception(
        'Unable to update product. HTTP Status: ${response.statusCode}, '
        'Response: ${response.body}',
      );
    }
  }

  Future<void> deleteProduct(int id) async {
    final url = Uri.parse('$baseUrl/products/$id');

    final response = await http
        .delete(url, headers: await _headers())
        .timeout(const Duration(seconds: 15));

    if (response.statusCode != 204 && response.statusCode != 200) {
      throw Exception(
        'Unable to delete product. '
        'HTTP Status: ${response.statusCode}, '
        'Response: ${response.body}',
      );
    }
  }

  // ---------- Cart (customers only) ----------

  Future<Cart> fetchCart() async {
    final response = await http
        .get(Uri.parse('$baseUrl/cart'), headers: await _headers())
        .timeout(const Duration(seconds: 15));

    return _readCart(response, 'load cart');
  }

  Future<Cart> addToCart({
    required int productId,
    required int quantity,
  }) async {
    final response = await http
        .post(
          Uri.parse('$baseUrl/cart/items'),
          headers: await _headers(),
          body: jsonEncode({'productId': productId, 'quantity': quantity}),
        )
        .timeout(const Duration(seconds: 15));

    return _readCart(response, 'add item');
  }

  Future<Cart> updateCartItem({
    required int itemId,
    required int quantity,
  }) async {
    final response = await http
        .put(
          Uri.parse('$baseUrl/cart/items/$itemId'),
          headers: await _headers(),
          body: jsonEncode({'quantity': quantity}),
        )
        .timeout(const Duration(seconds: 15));

    return _readCart(response, 'update cart item');
  }

  Future<Cart> removeCartItem(int itemId) async {
    final response = await http
        .delete(
          Uri.parse('$baseUrl/cart/items/$itemId'),
          headers: await _headers(),
        )
        .timeout(const Duration(seconds: 15));

    return _readCart(response, 'remove cart item');
  }

  Future<Cart> clearCart() async {
    final response = await http
        .delete(Uri.parse('$baseUrl/cart'), headers: await _headers())
        .timeout(const Duration(seconds: 15));

    return _readCart(response, 'clear cart');
  }

  Future<PlaceOrderResponse> placeOrder() async {
    final response = await http
        .post(Uri.parse('$baseUrl/orders'), headers: await _headers())
        .timeout(const Duration(seconds: 15));

    if (response.statusCode == 201) {
      return PlaceOrderResponse.fromJson(
        jsonDecode(response.body) as Map<String, dynamic>,
      );
    }

    throw _serverError(response, 'place order');
  }

  // Every cart endpoint answers with the whole cart
  Cart _readCart(http.Response response, String action) {
    if (response.statusCode == 200) {
      return Cart.fromJson(jsonDecode(response.body) as Map<String, dynamic>);
    }

    throw _serverError(response, action);
  }

  // Use the server's {"error": "..."} message when there is one
  ApiError _serverError(http.Response response, String action) {
    try {
      final message = jsonDecode(response.body)['error'];
      if (message is String) return ApiError(message);
    } catch (_) {}
    return ApiError('Unable to $action. HTTP ${response.statusCode}');
  }

  // GET customer's order history
  Future<List<OrderResponse>> fetchCustomerOrders() async {
    final url = Uri.parse('$baseUrl/orders');

    final response = await http
        .get(url, headers: await _headers())
        .timeout(const Duration(seconds: 15));

    if (response.statusCode == 200) {
      final List<dynamic> decodedData = jsonDecode(response.body);

      return decodedData
          .map((item) => OrderResponse.fromJson(item as Map<String, dynamic>))
          .toList();
    }

    throw Exception(
      'Unable to load order history. '
      'HTTP ${response.statusCode}: ${response.body}',
    );
  }

  // GET individual customer order details
  Future<OrderResponse> fetchCustomerOrder(int orderId) async {
    final url = Uri.parse('$baseUrl/orders/$orderId');

    final response = await http
        .get(url, headers: await _headers())
        .timeout(const Duration(seconds: 15));

    if (response.statusCode == 200) {
      return OrderResponse.fromJson(
        jsonDecode(response.body) as Map<String, dynamic>,
      );
    }

    throw Exception(
      'Unable to load order details. '
      'HTTP ${response.statusCode}: ${response.body}',
    );
  }

  // GET all orders - ADMIN ONLY
  Future<List<OrderResponse>> fetchAllOrders() async {
    final url = Uri.parse('$baseUrl/admin/orders');

    final response = await http
        .get(url, headers: await _headers())
        .timeout(const Duration(seconds: 15));

    if (response.statusCode == 200) {
      final List<dynamic> decodedData = jsonDecode(response.body);

      return decodedData
          .map((item) => OrderResponse.fromJson(item as Map<String, dynamic>))
          .toList();
    }

    throw Exception(
      'Unable to load all orders. '
      'HTTP ${response.statusCode}: ${response.body}',
    );
  }

  // The backend's order-detail endpoint permits admins to view any order.
  Future<OrderResponse> fetchAdminOrder(int orderId) async {
    final url = Uri.parse('$baseUrl/orders/$orderId');

    final response = await http
        .get(url, headers: await _headers())
        .timeout(const Duration(seconds: 15));

    if (response.statusCode == 200) {
      return OrderResponse.fromJson(
        jsonDecode(response.body) as Map<String, dynamic>,
      );
    }

    throw Exception(
      'Unable to load order. '
      'HTTP ${response.statusCode}: ${response.body}',
    );
  }

  Future<OrderResponse> updateOrderStatus({
    required int orderId,
    required String status,
  }) async {
    final url = Uri.parse('$baseUrl/admin/orders/$orderId/status');

    final response = await http
        .put(
          url,
          headers: await _headers(),
          body: jsonEncode({'status': status}),
        )
        .timeout(const Duration(seconds: 15));

    if (response.statusCode == 200) {
      return OrderResponse.fromJson(
        jsonDecode(response.body) as Map<String, dynamic>,
      );
    }

    throw Exception(
      'Unable to update order status. '
      'HTTP ${response.statusCode}: ${response.body}',
    );
  }
}
