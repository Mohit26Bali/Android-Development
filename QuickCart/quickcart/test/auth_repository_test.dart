import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:quickcart/repositories/auth_repository.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('login saves the token and logout removes it', () async {
    FlutterSecureStorage.setMockInitialValues({});
    final repository = AuthRepository();
    late Uri requested;

    final auth = await http.runWithClient(
      () => repository.login(email: 'a@example.com', password: 'secret'),
      () => MockClient((request) async {
        requested = request.url;
        return http.Response(
          jsonEncode({
            'token': 'abc',
            'tokenType': 'Bearer',
            'userId': 2,
            'name': 'A',
            'email': 'a@example.com',
            'role': 'CUSTOMER',
          }),
          200,
        );
      }),
    );

    expect(requested.toString(), 'http://10.0.2.2:8080/api/auth/login');
    expect(auth.isCustomer, true);
    expect(await repository.getToken(), 'abc');

    await repository.logout();
    expect(await repository.getToken(), isNull);
  });
}
