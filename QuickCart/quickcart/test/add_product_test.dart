import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:quickcart/viewmodels/product_viewmodel.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() => FlutterSecureStorage.setMockInitialValues({'jwt_token': 'abc'}));

  test('addProduct sends every field the backend requires', () async {
    late http.Request sent;

    await http.runWithClient(
      () => ProductViewModel().addProduct(
        name: 'Ring Light',
        price: 599,
        description: 'Clip-on light',
        category: 'Video',
        stockQuantity: 12,
        features: [],
      ),
      () => MockClient((request) async {
        sent = request;
        return http.Response('{}', 201);
      }),
    );

    expect(sent.method, 'POST');
    expect(sent.headers['Authorization'], 'Bearer abc');
    expect(jsonDecode(sent.body), {
      'name': 'Ring Light',
      'price': 599,
      'description': 'Clip-on light',
      'category': 'Video',
      'stockQuantity': 12,
    });
  });
}
