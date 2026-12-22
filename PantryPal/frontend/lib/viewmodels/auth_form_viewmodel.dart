import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../services/auth_service.dart';
import '../utils/validators.dart';
import 'auth_viewmodel.dart';

/// State and rules of the sign-in / create-account form: which mode it is in, whether it is busy, and the error messages.
/// The screen passes the typed values to [submit]; this class validates them, calls the service and reports the result.
class AuthFormViewModel extends ChangeNotifier {
  final AuthService _service;
  final AuthViewModel _session;
  AuthFormViewModel(this._service, this._session);

  bool registerMode = false;
  bool hidePassword = true;
  bool busy = false;
  String? banner; // top-level problem (wrong password, no connection...)
  Map<String, String> errors = {}; // per-field messages (client rules + the server's fieldErrors)

  String? errorFor(String field) => errors[field];

  void toggleMode() {
    registerMode = !registerMode;
    banner = null;
    errors = {};
    notifyListeners();
  }

  void setRegisterMode(bool value) {
    if (registerMode == value) return;
    registerMode = value;
    notifyListeners();
  }

  void toggleHidePassword() {
    hidePassword = !hidePassword;
    notifyListeners();
  }

  /// Returns true when the user is now signed in. On failure it fills [errors] / [banner] for the screen to show.
  Future<bool> submit({required String name, required String email, required String password}) async {
    banner = null;
    errors = _check(name: name, email: email, password: password);
    if (errors.isNotEmpty) {
      notifyListeners();
      return false;
    }
    busy = true;
    notifyListeners();
    try {
      final user = registerMode ? await _service.register(name, email, password) : await _service.login(email, password);
      busy = false;
      _session.establish(user); // the app's gate swaps the login screen for the app
      return true;
    } on ApiException catch (e) {
      busy = false;
      errors = e.status == 409 ? {'email': e.message} : e.fieldErrors;
      banner = errors.isEmpty ? e.message : null;
      notifyListeners();
      return false;
    }
  }

  Map<String, String> _check({required String name, required String email, required String password}) {
    final e = <String, String>{};
    if (registerMode && name.trim().isEmpty) e['name'] = 'Name is required';
    if (!isValidEmail(email)) e['email'] = 'Enter a valid email';
    if (password.isEmpty) {
      e['password'] = 'Password is required';
    } else if (registerMode && !passwordMeetsRules(password)) {
      e['password'] = 'Use 8+ characters with a letter and a number';
    }
    return e;
  }
}
