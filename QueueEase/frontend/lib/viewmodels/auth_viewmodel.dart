import 'package:flutter/foundation.dart';
import '../models/auth_user.dart';
import '../services/auth_service.dart';

/// Who is signed in (the session). Screens watch [user]; main.dart hooks [onSignedIn] / [onSignedOut] to load or wipe the app's data.
class AuthViewModel extends ChangeNotifier {
  final AuthService _service;
  AuthViewModel(this._service);

  AuthUser? user;
  bool checking = true; // true only while a saved token is being validated at app start
  bool sessionExpired = false;
  VoidCallback? onSignedIn;
  VoidCallback? onSignedOut;

  bool get signedIn => user != null;

  /// App start: restores a saved session if there is one.
  Future<void> restore() async {
    _service.loadSavedToken();
    user = await _service.restoreSession();
    checking = false;
    notifyListeners();
    if (signedIn) onSignedIn?.call();
  }

  /// Called by the login form after the server accepted the credentials.
  void establish(AuthUser u) {
    user = u;
    sessionExpired = false;
    notifyListeners();
    onSignedIn?.call();
  }

  Future<void> signOut({bool expired = false}) async {
    if (!signedIn) return; // avoid loops when several requests fail with 401 at once
    await _service.signOut();
    user = null;
    sessionExpired = expired;
    notifyListeners();
    onSignedOut?.call();
  }
}
