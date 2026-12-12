import 'package:flutter/foundation.dart';

import '../models/cart.dart';
import '../models/order_response.dart';
import '../repositories/cart_repository.dart';

class CartViewModel extends ChangeNotifier {
  final CartRepository _repository = CartRepository();

  Cart? _cart;
  bool _isLoading = false;
  String? _errorMessage;

  Cart? get cart => _cart;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  List<CartItem> get cartItems => _cart?.items ?? [];

  double get grandTotal => _cart?.totalAmount ?? 0.0;

  int get totalQuantity => _cart?.totalItems ?? 0;

  // How many of this product are in the cart (0 if none)
  int quantityOf(int productId) => cartItems
      .where((item) => item.productId == productId)
      .fold(0, (sum, item) => sum + item.quantity);

  // Forget the cart on logout, so the next user never sees it
  void reset() {
    _cart = null;
    _errorMessage = null;
    notifyListeners();
  }

  Future<void> loadCart() async {
    await _performCartOperation(_repository.loadCart);
  }

  Future<void> addItem({required int productId, int quantity = 1}) async {
    await _performCartOperation(
      () => _repository.addItem(productId: productId, quantity: quantity),
    );
  }

  Future<void> updateItem({required int itemId, required int quantity}) async {
    if (quantity <= 0) {
      await removeItem(itemId);
      return;
    }

    await _performCartOperation(
      () => _repository.updateItem(itemId: itemId, quantity: quantity),
    );
  }

  Future<void> removeItem(int itemId) async {
    await _performCartOperation(() => _repository.removeItem(itemId));
  }

  Future<void> clearCart() async {
    await _performCartOperation(_repository.clearCart);
  }

  Future<PlaceOrderResponse?> placeOrder() async {
    if (_isLoading) return null;

    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final response = await _repository.placeOrder();
      _cart = Cart(
        cartId: _cart?.cartId ?? 0,
        items: const [],
        totalAmount: 0,
        totalItems: 0,
      );
      return response;
    } catch (e) {
      _errorMessage = e.toString();
      return null;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> _performCartOperation(Future<Cart> Function() operation) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      _cart = await operation();
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }
}
