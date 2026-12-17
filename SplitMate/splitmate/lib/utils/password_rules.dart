// One requirement for a password, with the check for it
class PasswordRule {
  final String label;
  final bool Function(String password) isMet;

  const PasswordRule(this.label, this.isMet);
}

// The same rules the backend enforces with @StrongPassword
final passwordRules = <PasswordRule>[
  PasswordRule('At least 8 characters', (p) => p.length >= 8),
  PasswordRule('An uppercase letter', (p) => RegExp(r'[A-Z]').hasMatch(p)),
  PasswordRule('A lowercase letter', (p) => RegExp(r'[a-z]').hasMatch(p)),
  PasswordRule('A number', (p) => RegExp(r'[0-9]').hasMatch(p)),
  PasswordRule(
      'A special character', (p) => RegExp(r'[^A-Za-z0-9\s]').hasMatch(p)),
];

bool isStrongPassword(String password) =>
    passwordRules.every((rule) => rule.isMet(password));
