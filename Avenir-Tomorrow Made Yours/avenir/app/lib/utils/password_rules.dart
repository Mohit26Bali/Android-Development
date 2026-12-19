/// One rule a new password must meet, and whether the text meets it.
class PasswordRule {
  final String label;
  final bool Function(String) test;

  const PasswordRule(this.label, this.test);
}

/// The same rules the backend enforces.
final passwordRules = <PasswordRule>[
  PasswordRule('At least 8 characters', (p) => p.length >= 8),
  PasswordRule('An uppercase letter', (p) => p.contains(RegExp(r'[A-Z]'))),
  PasswordRule('A lowercase letter', (p) => p.contains(RegExp(r'[a-z]'))),
  PasswordRule('A number', (p) => p.contains(RegExp(r'[0-9]'))),
  PasswordRule('A symbol such as ! @ #', (p) => p.contains(RegExp(r'[^A-Za-z0-9]'))),
];

bool isStrongPassword(String password) =>
    passwordRules.every((rule) => rule.test(password));
