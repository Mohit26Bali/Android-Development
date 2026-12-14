import 'package:flutter_test/flutter_test.dart';
import 'package:quickcart/models/product.dart';
import 'package:quickcart/viewmodels/product_detail_viewmodel.dart';

void main() {
  test('quantity cannot pass the stock that is left', () {
    final product = Product.fromJson({
      'id': 1,
      'name': 'Hub',
      'price': 10,
      'category': 'c',
      'description': 'd',
      'stockQuantity': 3,
    });
    final detail = ProductDetailViewModel(product);

    // one already in the cart, so at most 2 more
    expect(detail.available(1), 2);
    detail.increase();
    expect(detail.quantity, 2);
    expect(detail.canIncrease(1), false);
    expect(detail.available(3), 0);
  });
}
