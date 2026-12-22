import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/profile.dart';
import '../services/auth_service.dart';

/// Who is signed in, and the list of profiles for the picker. Sign-in is "pick yourself, enter your PIN".
/// main.dart hooks [onSignedIn] / [onSignedOut] to load or wipe the household's data.
class AuthViewModel extends ChangeNotifier {
  final AuthService _service;
  AuthViewModel(this._service);

  Profile? me;
  List<Profile> profiles = [];
  bool checking = true; // true only while a saved token is being validated at app start
  bool loadingProfiles = false;
  ApiException? profilesError;
  bool sessionExpired = false;
  VoidCallback? onSignedIn;
  VoidCallback? onSignedOut;

  bool get signedIn => me != null;
  bool get isAdult => me?.adult ?? false;

  Future<void> restore() async {
    _service.loadSavedToken();
    me = await _service.restoreSession();
    checking = false;
    notifyListeners();
    if (signedIn) {
      onSignedIn?.call();
    } else {
      loadProfiles();
    }
  }

  Future<void> loadProfiles() async {
    loadingProfiles = true;
    profilesError = null;
    notifyListeners();
    try {
      profiles = await _service.profiles();
    } on ApiException catch (e) {
      profilesError = e;
    }
    loadingProfiles = false;
    notifyListeners();
  }

  /// Returns null when signed in, otherwise the message to show (401 wrong PIN, 429 locked out, no connection...).
  Future<String?> login(int memberId, String pin) async {
    try {
      me = await _service.login(memberId, pin);
    } on ApiException catch (e) {
      return e.message;
    }
    sessionExpired = false;
    notifyListeners();
    onSignedIn?.call();
    return null;
  }

  Future<void> signOut({bool expired = false}) async {
    if (!signedIn) return; // avoid loops when several requests fail with 401 at once
    await _service.signOut();
    me = null;
    sessionExpired = expired;
    notifyListeners();
    onSignedOut?.call();
    loadProfiles();
  }
}
