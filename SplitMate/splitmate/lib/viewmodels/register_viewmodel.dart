import 'package:flutter/foundation.dart';

import '../utils/password_rules.dart';

// What the sign-up screen needs: the password typed so far, for the checklist.
// Creating the account itself goes through AuthViewModel, which the whole app
// listens to, so the app can switch screens once you are logged in.
class RegisterViewModel extends ChangeNotifier {
  String password = '';

  bool get passwordStrong => isStrongPassword(password);

  void setPassword(String value) {
    password = value;
    notifyListeners(); // the checklist ticks update
  }

  // Resets the form when the screen opens (no notify: the screen is being built)
  void start() {
    password = '';
  }
}
