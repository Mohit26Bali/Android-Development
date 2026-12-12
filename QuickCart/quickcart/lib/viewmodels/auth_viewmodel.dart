import 'package:flutter/foundation.dart';

import '../models/auth_response.dart';
import '../repositories/auth_repository.dart';

class AuthViewModel extends ChangeNotifier {
  final AuthRepository _repository = AuthRepository();

  AuthResponse? _currentUser;
  bool _isLoading = false;
  bool _isInitializing = true;
  String? _errorMessage;

  AuthResponse? get currentUser => _currentUser;

  bool get isLoading => _isLoading;

  // True until the saved session has been checked
  bool get isInitializing => _isInitializing;

  String? get errorMessage => _errorMessage;

  bool get isLoggedIn => _currentUser != null;

  bool get isAdmin => _currentUser?.isAdmin ?? false;

  bool get isCustomer => _currentUser?.isCustomer ?? false;

  // Restore the saved session when the application starts
  Future<void> restoreSession() async {
    _isInitializing = true;
    notifyListeners();

    try {
      _currentUser = await _repository.restoreSession();
    } catch (e) {
      _currentUser = null;
      _errorMessage = 'Unable to restore session.';
    } finally {
      _isInitializing = false;
      notifyListeners();
    }
  }

  Future<bool> login({
    required String email,
    required String password,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      _currentUser = await _repository.login(
        email: email,
        password: password,
      );

      return true;
    } catch (e) {
      _errorMessage = _messageFor(e);
      return false;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  // Never show raw exceptions to the user
  String _messageFor(Object error) {
    if (error is AuthException) return error.message;

    return 'Cannot reach the server. Check your connection and try again.';
  }

  Future<bool> register({
    required String name,
    required String email,
    required String password,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      _currentUser = await _repository.register(
        name: name,
        email: email,
        password: password,
      );

      return true;
    } catch (e) {
      _errorMessage = _messageFor(e);
      return false;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> logout() async {
    await _repository.logout();
    _currentUser = null;
    _errorMessage = null;
    notifyListeners();
  }

  void clearError() {
    _errorMessage = null;
    notifyListeners();
  }
}
