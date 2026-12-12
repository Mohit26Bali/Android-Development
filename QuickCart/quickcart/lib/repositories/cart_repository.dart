import '../models/cart.dart';
import '../models/order_response.dart';
import '../services/api_service.dart';

class CartRepository {
  final ApiService _apiService = ApiService();

  Future<Cart> loadCart() {
    return _apiService.fetchCart();
  }

  Future<Cart> addItem({required int productId, required int quantity}) {
    return _apiService.addToCart(productId: productId, quantity: quantity);
  }

  Future<Cart> updateItem({required int itemId, required int quantity}) {
    return _apiService.updateCartItem(itemId: itemId, quantity: quantity);
  }

  Future<Cart> removeItem(int itemId) {
    return _apiService.removeCartItem(itemId);
  }

  Future<Cart> clearCart() {
    return _apiService.clearCart();
  }

  Future<PlaceOrderResponse> placeOrder() {
    return _apiService.placeOrder();
  }
}
