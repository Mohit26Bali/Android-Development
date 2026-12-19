import 'dart:convert';
import 'dart:math';

import 'package:crypto/crypto.dart';

import '../repositories/pin_repository.dart';

/// The app-lock rules: a 4 digit PIN, stored only as a salted hash.
class PinService {
  final PinRepository _repository = PinRepository();

  Future<bool> hasPin() async => await _repository.read() != null;

  /// Null when the PIN is acceptable, otherwise the reason.
  String? check(String? pin) {
    if (pin == null || !RegExp(r'^\d{4}$').hasMatch(pin)) {
      return 'A PIN is exactly 4 digits';
    }
    return null;
  }

  Future<void> setPin(String pin) async {
    final random = Random.secure();
    final salt = base64Url.encode(List<int>.generate(16, (_) => random.nextInt(256)));
    await _repository.save(salt, _hash(salt, pin));
  }

  Future<bool> verify(String pin) async {
    final saved = await _repository.read();
    if (saved == null) return false;
    return _hash(saved.$1, pin) == saved.$2;
  }

  Future<void> remove() => _repository.clear();

  String _hash(String salt, String pin) =>
      sha256.convert(utf8.encode('$salt:$pin')).toString();
}
