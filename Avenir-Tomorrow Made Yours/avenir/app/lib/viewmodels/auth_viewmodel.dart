import 'package:flutter/foundation.dart';

import '../models/user_session.dart';
import '../data/api_client.dart';
import '../services/auth_service.dart';

/// Login state. Screens listen to it and rebuild when it changes.
class AuthViewModel extends ChangeNotifier {
  final AuthService _service = AuthService();

  UserSession? user;
  int loginCount = 0; // grows with each password login or sign-up
  bool isStarting = true; // true while the saved login is being checked
  bool isLoading = false;
  String? error;

  /// On app start: stay logged in if the saved token is still valid.
  Future<void> restoreSession() async {
    user = await _service.restoreSession();

    isStarting = false;
    notifyListeners();
  }

  /// Log in, save the token and remember who the user is.
  Future<void> login(String email, String password) async {
    isLoading = true;
    error = null;
    notifyListeners();

    try {
      user = await _service.login(email, password);
      loginCount++;
    } on ApiException catch (e) {
      error = e.message;
    }

    isLoading = false;
    notifyListeners();
  }

  /// Sign up. On success the user is logged in and main.dart switches screens.
  Future<void> register({
    required String name,
    required String email,
    required String phone,
    required String password,
  }) async {
    isLoading = true;
    error = null;
    notifyListeners();

    try {
      user = await _service.register(
        name: name,
        email: email,
        phone: phone,
        password: password,
      );
      loginCount++;
    } on ApiException catch (e) {
      error = e.message;
    }

    isLoading = false;
    notifyListeners();
  }

  /// Re-reads the saved token, e.g. after the name was changed.
  Future<void> reloadSession() async {
    user = await _service.restoreSession();
    notifyListeners();
  }

  void clearError() {
    error = null;
  }

  /// Forget the token and go back to the login screen.
  Future<void> logout() async {
    await _service.logout();
    user = null;
    error = null;
    notifyListeners();
  }
}
