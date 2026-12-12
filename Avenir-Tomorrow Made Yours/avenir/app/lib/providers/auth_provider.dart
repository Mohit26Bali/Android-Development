import 'package:flutter/foundation.dart';

import '../models/user_session.dart';
import '../services/api_service.dart';
import '../services/token_storage.dart';

/// Login state. Screens listen to it and rebuild when it changes.
class AuthProvider extends ChangeNotifier {
  final ApiService _api = ApiService();
  final TokenStorage _tokenStorage = TokenStorage();

  UserSession? user;
  bool isStarting = true; // true while the saved login is being checked
  bool isLoading = false;
  String? error;

  /// On app start: stay logged in if the saved token is still valid.
  Future<void> restoreSession() async {
    final token = await _tokenStorage.read();
    user = token == null ? null : UserSession.fromToken(token);
    if (user == null) await _tokenStorage.clear();

    isStarting = false;
    notifyListeners();
  }

  /// Log in, save the token and remember who the user is.
  Future<void> login(String email, String password) async {
    isLoading = true;
    error = null;
    notifyListeners();

    try {
      final token = await _api.login(email, password);
      await _tokenStorage.save(token);
      user = UserSession.fromToken(token);
    } on ApiException catch (e) {
      error = e.message;
    }

    isLoading = false;
    notifyListeners();
  }

  /// Forget the token and go back to the login screen.
  Future<void> logout() async {
    await _tokenStorage.clear();
    user = null;
    error = null;
    notifyListeners();
  }
}
