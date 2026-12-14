import 'package:flutter/foundation.dart';

import '../models/product.dart';

// UI state for the product detail page: the quantity being chosen
// and the total price for that quantity.
class ProductDetailViewModel extends ChangeNotifier {

  final Product product;

  ProductDetailViewModel(this.product);

  int _quantity = 1;

  int get quantity => _quantity;

  double get total => product.price * _quantity;

  bool get canDecrease => _quantity > 1;

  // Units the customer can still add: stock minus what the cart already holds
  int available(int inCart) => product.stockQuantity - inCart;

  bool canIncrease(int inCart) => _quantity < available(inCart);

  void increase() {
    _quantity++;
    notifyListeners();
  }

  void decrease() {
    if (!canDecrease) return;
    _quantity--;
    notifyListeners();
  }

  void reset() {
    _quantity = 1;
    notifyListeners();
  }
}
