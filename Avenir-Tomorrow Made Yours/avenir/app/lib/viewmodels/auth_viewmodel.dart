import 'package:flutter/foundation.dart';

import '../models/user_session.dart';
import '../repositories/auth_repository.dart';
import '../services/api_service.dart';

/// Login state. Screens listen to it and rebuild when it changes.
class AuthViewModel extends ChangeNotifier {
  final AuthRepository _repository = AuthRepository();

  UserSession? user;
  bool isStarting = true; // true while the saved login is being checked
  bool isLoading = false;
  String? error;

  /// On app start: stay logged in if the saved token is still valid.
  Future<void> restoreSession() async {
    user = await _repository.restoreSession();

    isStarting = false;
    notifyListeners();
  }

  /// Log in, save the token and remember who the user is.
  Future<void> login(String email, String password) async {
    isLoading = true;
    error = null;
    notifyListeners();

    try {
      user = await _repository.login(email, password);
    } on ApiException catch (e) {
      error = e.message;
    }

    isLoading = false;
    notifyListeners();
  }

  /// Forget the token and go back to the login screen.
  Future<void> logout() async {
    await _repository.logout();
    user = null;
    error = null;
    notifyListeners();
  }
}
