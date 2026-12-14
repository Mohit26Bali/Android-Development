import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:quickcart/viewmodels/product_viewmodel.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() => FlutterSecureStorage.setMockInitialValues({'jwt_token': 'abc'}));

  test('updateProduct sends PUT with every field, keeping features', () async {
    late http.Request sent;

    await http.runWithClient(
      () => ProductViewModel().updateProduct(
        id: 205,
        name: 'Ring Light',
        price: 649,
        description: 'Clip-on light',
        category: 'Video',
        features: ['USB powered'],
        stockQuantity: 7,
      ),
      () => MockClient((request) async {
        sent = request;
        return http.Response('{}', 200);
      }),
    );

    expect(sent.method, 'PUT');
    expect(sent.url.path, '/api/products/205');
    expect(jsonDecode(sent.body), {
      'name': 'Ring Light',
      'price': 649,
      'description': 'Clip-on light',
      'category': 'Video',
      'features': ['USB powered'],
      'stockQuantity': 7,
    });
  });

  test('deleteProduct sends DELETE and accepts 204', () async {
    late http.Request sent;

    await http.runWithClient(
      () => ProductViewModel().deleteProduct(205),
      () => MockClient((request) async {
        sent = request;
        return http.Response('', 204);
      }),
    );

    expect(sent.method, 'DELETE');
    expect(sent.headers['Authorization'], 'Bearer abc');
    expect(sent.url.path, '/api/products/205');
  });
}
