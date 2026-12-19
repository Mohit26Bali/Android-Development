import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Keeps the app-lock PIN's salt and hash in the phone's encrypted storage.
/// The PIN itself is never stored.
class PinRepository {
  static const _storage = FlutterSecureStorage();
  static const _saltKey = 'pin_salt';
  static const _hashKey = 'pin_hash';

  Future<(String, String)?> read() async {
    final salt = await _storage.read(key: _saltKey);
    final hash = await _storage.read(key: _hashKey);
    return salt == null || hash == null ? null : (salt, hash);
  }

  Future<void> save(String salt, String hash) async {
    await _storage.write(key: _saltKey, value: salt);
    await _storage.write(key: _hashKey, value: hash);
  }

  Future<void> clear() async {
    await _storage.delete(key: _saltKey);
    await _storage.delete(key: _hashKey);
  }
}
