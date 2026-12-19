import 'package:flutter/foundation.dart';

import '../services/pin_service.dart';

/// The app lock: is a PIN set, and is the app locked right now?
class LockViewModel extends ChangeNotifier {
  static const maxTries = 5;

  final PinService _service = PinService();

  bool hasPin = false;
  bool isLocked = false;
  int failures = 0;

  /// On app start: remember whether a PIN is set, and lock if so.
  Future<void> load() async {
    hasPin = await _service.hasPin();
    isLocked = hasPin;
    notifyListeners();
  }

  String? check(String? pin) => _service.check(pin);

  /// The app went to the background: ask for the PIN on return.
  void lockNow() {
    if (!hasPin || isLocked) return;
    isLocked = true;
    failures = 0;
    notifyListeners();
  }

  /// A fresh password login proves who is here, so no PIN is needed.
  void release() {
    if (!isLocked) return;
    isLocked = false;
    failures = 0;
    notifyListeners();
  }

  /// True when the PIN was right. After too many wrong ones [tooMany] is true.
  Future<bool> unlock(String pin) async {
    if (await _service.verify(pin)) {
      isLocked = false;
      failures = 0;
      notifyListeners();
      return true;
    }
    failures++;
    notifyListeners();
    return false;
  }

  bool get tooMany => failures >= maxTries;

  Future<void> setPin(String pin) async {
    await _service.setPin(pin);
    hasPin = true;
    notifyListeners();
  }

  /// Turning the lock off needs the current PIN. Returns true on success.
  Future<bool> removePin(String currentPin) async {
    if (!await _service.verify(currentPin)) return false;
    await _service.remove();
    hasPin = false;
    isLocked = false;
    notifyListeners();
    return true;
  }

  /// On logout the PIN stays (it belongs to the phone), but the lock resets.
  void reset() {
    isLocked = false;
    failures = 0;
    notifyListeners();
  }
}
