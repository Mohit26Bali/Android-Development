import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:quickcart/viewmodels/cart_viewmodel.dart';

String _cart(int quantity) => jsonEncode({
  'cartId': 1,
  'items': [
    {
      'itemId': 10,
      'productId': 205,
      'productName': 'Ring Light',
      'unitPrice': 599.0,
      'quantity': quantity,
      'subtotal': 599.0 * quantity,
    },
  ],
  'totalAmount': 599.0 * quantity,
  'totalItems': quantity,
});

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() => FlutterSecureStorage.setMockInitialValues({'jwt_token': 'abc'}));

  test('cart calls use productId to add and itemId to change', () async {
    final calls = <String>[];

    await http.runWithClient(
      () async {
        final vm = CartViewModel();

        await vm.addItem(productId: 205, quantity: 2);
        expect(vm.quantityOf(205), 2);
        expect(vm.grandTotal, 1198);

        await vm.updateItem(itemId: 10, quantity: 3);
        expect(vm.totalQuantity, 3);

        await vm.removeItem(10);
        await vm.clearCart();
        expect(vm.errorMessage, isNull);
      },
      () => MockClient((request) async {
        expect(request.headers['Authorization'], 'Bearer abc');
        calls.add('${request.method} ${request.url.path} ${request.body}');
        return http.Response(_cart(request.method == 'PUT' ? 3 : 2), 200);
      }),
    );

    expect(calls, [
      'POST /api/cart/items {"productId":205,"quantity":2}',
      'PUT /api/cart/items/10 {"quantity":3}',
      'DELETE /api/cart/items/10 ',
      'DELETE /api/cart ',
    ]);
  });

  test('a failed call keeps the cart and sets an error', () async {
    var fail = false;

    await http.runWithClient(() async {
      final vm = CartViewModel();
      await vm.loadCart();

      fail = true;
      await vm.addItem(productId: 205);

      expect(vm.totalQuantity, 2);
      expect(vm.errorMessage, contains('403'));
    }, () => MockClient((_) async {
      return fail ? http.Response('', 403) : http.Response(_cart(2), 200);
    }));
  });
}
