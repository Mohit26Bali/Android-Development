import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/login_response.dart';
import '../services/auth_service.dart';
import '../services/group_service.dart';

// What the login screen shows: loading, error and who is logged in
class AuthViewModel extends ChangeNotifier {
  final AuthService _authService;
  final GroupService _groupService;

  AuthViewModel(this._authService, this._groupService);

  bool _loading = false;
  String? _error;

  bool get loading => _loading;
  String? get error => _error;
  LoginResponse? get user => _authService.user;

  // Forgets an old error, for example when the sign-up screen opens
  // (no notify: it runs while that screen is being built)
  void clearError() {
    _error = null;
  }

  // Creating an account also logs you in. Returns true if it worked.
  Future<bool> register(String name, String email, String password) async {
    _loading = true;
    _error = null;
    notifyListeners();

    try {
      await _authService.register(name, email, password);
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      return false;
    } finally {
      _loading = false;
      notifyListeners(); // the app sees the new user and switches screens
    }
  }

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
    _groupService.reset(); // forget the open group too
    notifyListeners();
  }
}
