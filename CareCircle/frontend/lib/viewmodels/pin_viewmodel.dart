import 'package:flutter/foundation.dart';
import '../models/profile.dart';
import '../utils/constants.dart';
import 'auth_viewmodel.dart';

/// The PIN pad's state: the digits typed so far, whether a sign-in is in flight and the last error.
/// The PIN submits itself as soon as the last digit is entered. After 5 wrong tries the server locks that profile (429).
class PinViewModel extends ChangeNotifier {
  final AuthViewModel _auth;
  final Profile profile;
  PinViewModel(this._auth, this.profile);

  String pin = '';
  bool busy = false;
  String? error;

  /// Adds a digit. Returns the sign-in future when this digit completed the PIN (null otherwise).
  Future<bool>? press(String digit) {
    if (busy || pin.length >= pinLength) return null;
    pin += digit;
    error = null;
    notifyListeners();
    return pin.length == pinLength ? submit() : null;
  }

  void backspace() {
    if (busy || pin.isEmpty) return;
    pin = pin.substring(0, pin.length - 1);
    error = null;
    notifyListeners();
  }

  /// True when signed in. On failure the pad clears and [error] holds the server's message.
  Future<bool> submit() async {
    busy = true;
    notifyListeners();
    final message = await _auth.login(profile.id, pin);
    busy = false;
    if (message != null) {
      pin = '';
      error = message;
    }
    notifyListeners();
    return message == null;
  }
}
