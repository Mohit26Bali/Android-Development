import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/auth_user.dart';
import '../services/auth_service.dart';

/// Who is signed in and which ROLE they are acting as. The role drives the look of the whole app (residents get the light theme,
/// technicians the dark one). [swapEpoch] increases whenever the role changes so the hazard-stripe wipe in main.dart can play.
/// main.dart hooks [onSignedIn] / [onSignedOut] / [onRoleChanged] to load or wipe the app's data.
class AuthViewModel extends ChangeNotifier {
  final AuthService _service;
  AuthViewModel(this._service);

  AuthUser? user;
  bool checking = true; // true only while a saved token is being validated at app start
  bool sessionExpired = false;
  bool switching = false;
  int swapEpoch = 0;
  VoidCallback? onSignedIn;
  VoidCallback? onSignedOut;
  VoidCallback? onRoleChanged;

  bool get signedIn => user != null;
  bool get isTechnician => user?.isTechnician ?? false;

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

  /// Switches to the other role. Returns null when it worked, otherwise the message to show (e.g. 403 for accounts without that role).
  /// Order matters for the transition: start the wipe first, let it cover the screen, and only then change the user (and the theme).
  Future<String?> switchRole(UserRole target) async {
    if (user == null || user!.role == target || switching) return null;
    switching = true;
    try {
      final next = await _service.switchRole(target);
      swapEpoch++;
      notifyListeners(); // the wipe begins and sweeps across the screen
      await Future.delayed(const Duration(milliseconds: 380));
      user = next;
      switching = false;
      notifyListeners(); // theme and screens change while the stripes cover the screen
      onRoleChanged?.call();
      return null;
    } on ApiException catch (e) {
      switching = false;
      notifyListeners();
      return e.message;
    }
  }

  Future<void> signOut({bool expired = false}) async {
    if (!signedIn) return; // avoid loops when several requests fail with 401 at once
    await _service.signOut();
    user = null;
    sessionExpired = expired;
    switching = false;
    notifyListeners();
    onSignedOut?.call();
  }
}
