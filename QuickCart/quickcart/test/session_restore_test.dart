import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:quickcart/viewmodels/auth_viewmodel.dart';

String _token(DateTime expiry) {
  final payload = base64Url
      .encode(
        utf8.encode(
          jsonEncode({
            'sub': 'a@example.com',
            'userId': 2,
            'name': 'A',
            'role': 'ADMIN',
            'exp': expiry.millisecondsSinceEpoch ~/ 1000,
          }),
        ),
      )
      .replaceAll('=', '');
  return 'header.$payload.signature';
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  Future<AuthViewModel> restore(String? token) async {
    FlutterSecureStorage.setMockInitialValues({
      'jwt_token': ?token,
    });
    final auth = AuthViewModel();
    await auth.restoreSession();
    expect(auth.isInitializing, false);
    return auth;
  }

  Future<String?> saved() =>
      const FlutterSecureStorage().read(key: 'jwt_token');

  test('a valid token restores the user', () async {
    final auth = await restore(
      _token(DateTime.now().add(const Duration(hours: 1))),
    );

    expect(auth.isAdmin, true);
    expect(auth.currentUser!.email, 'a@example.com');
    expect(await saved(), isNotNull);
  });

  test('expired or broken tokens are deleted', () async {
    for (final bad in [
      _token(DateTime.now().subtract(const Duration(minutes: 1))),
      'not-a-token',
    ]) {
      final auth = await restore(bad);
      expect(auth.isLoggedIn, false);
      expect(await saved(), isNull);
    }

    expect((await restore(null)).isLoggedIn, false);
  });
}
