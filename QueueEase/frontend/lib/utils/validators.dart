// Pure validation helpers shared by the forms' view models. The backend enforces the same rules, so these only give instant feedback.

/// A valid 10-digit Indian mobile number (starts with 6-9).
bool isValidMobile(String s) => RegExp(r'^[6-9]\d{9}$').hasMatch(s);

/// 8+ characters with at least one letter and one number (same rule as the backend's RegisterRequest).
bool passwordMeetsRules(String s) => RegExp(r'^(?=.*[A-Za-z])(?=.*\d).{8,}$').hasMatch(s);

/// 0 (empty) to 4 (strong): guidance for the strength meter only.
int passwordStrength(String pw) {
  if (pw.isEmpty) return 0;
  var score = 0;
  if (pw.length >= 8) score++;
  if (RegExp(r'[A-Za-z]').hasMatch(pw) && RegExp(r'\d').hasMatch(pw)) score++;
  if (RegExp(r'[A-Z]').hasMatch(pw) && RegExp(r'[a-z]').hasMatch(pw)) score++;
  if (RegExp(r'[^A-Za-z0-9]').hasMatch(pw) || pw.length >= 12) score++;
  return score;
}
