import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Keeps the JWT in the phone's encrypted storage.
class TokenStorage {
  static const _storage = FlutterSecureStorage();
  static const _key = 'jwt_token';

  Future<void> save(String token) => _storage.write(key: _key, value: token);

  Future<String?> read() => _storage.read(key: _key);

  Future<void> clear() => _storage.delete(key: _key);
}
