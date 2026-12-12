import 'package:flutter_test/flutter_test.dart';
import 'package:quickcart/models/product.dart';
import 'package:quickcart/viewmodels/product_detail_viewmodel.dart';

void main() {
  test('detail total follows the chosen quantity', () {
    const product = Product(
      id: 201,
      name: 'Wireless Mouse',
      price: 799,
      category: 'Accessories',
      description: 'Test product',
    );
    final vm = ProductDetailViewModel(product);

    expect(vm.total, 799);
    vm.increase();
    vm.increase();
    expect(vm.quantity, 3);
    expect(vm.total, 799 * 3);

    vm.decrease();
    vm.decrease();
    vm.decrease(); // stops at 1
    expect(vm.quantity, 1);
    expect(vm.canDecrease, false);
  });
}
