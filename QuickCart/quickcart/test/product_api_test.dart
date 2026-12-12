import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:quickcart/repositories/product_repository.dart';
import 'package:quickcart/viewmodels/product_viewmodel.dart';

const _json = [
  {
    'id': 201,
    'name': 'Wireless Mouse',
    'price': 799.0,
    'category': 'Accessories',
    'description': 'A mouse',
    'features': ['2.4 GHz wireless'],
  },
];

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() => FlutterSecureStorage.setMockInitialValues({'jwt_token': 'abc'}));

  test('GET /api/products is parsed into Product objects', () async {
    late Uri requested;
    // ApiService calls http.get directly, so swap the client for this zone
    final products = await http.runWithClient(
      () => ProductRepository().loadProducts(),
      () => MockClient((request) async {
        requested = request.url;
        return http.Response(jsonEncode(_json), 200);
      }),
    );

    expect(requested.toString(), 'http://10.0.2.2:8080/api/products');
    expect(products.single.name, 'Wireless Mouse');
    expect(products.single.price, 799);
    expect(products.single.features, ['2.4 GHz wireless']);
  });

  test('view model exposes products, then an error when the server is down',
      () async {
    await http.runWithClient(() async {
      final ok = ProductViewModel();
      await ok.loadProducts();
      expect(ok.products.length, 1);
      expect(ok.errorMessage, isNull);
      expect(ok.isLoading, false);
    }, () => MockClient((_) async => http.Response(jsonEncode(_json), 200)));

    await http.runWithClient(() async {
      final down = ProductViewModel();
      await down.loadProducts();
      expect(down.products, isEmpty);
      expect(down.errorMessage, contains('API Error'));
      expect(down.isLoading, false);
    }, () => MockClient((_) async => throw Exception('offline')));
  });
}
