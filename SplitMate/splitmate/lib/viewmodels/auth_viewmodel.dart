import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/login_response.dart';
import '../services/auth_service.dart';

// What the login screen shows: loading, error and who is logged in
class AuthViewModel extends ChangeNotifier {
  final AuthService _authService;

  AuthViewModel(this._authService);

  bool _loading = false;
  String? _error;

  bool get loading => _loading;
  String? get error => _error;
  LoginResponse? get user => _authService.user;

  // Returns true if the login worked
  Future<bool> login(String email, String password) async {
    _loading = true;
    _error = null;
    notifyListeners(); // the screen shows a spinner

    try {
      await _authService.login(email, password);
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      return false;
    } finally {
      _loading = false;
      notifyListeners(); // the screen updates again
    }
  }

  void logout() {
    _authService.logout();
    notifyListeners();
  }
}
