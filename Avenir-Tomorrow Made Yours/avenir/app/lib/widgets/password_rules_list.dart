import 'package:material_ui/material_ui.dart';

import '../utils/password_rules.dart';

/// A checklist that ticks off each rule as the user types.
class PasswordRulesList extends StatelessWidget {
  final String password;

  const PasswordRulesList({super.key, required this.password});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final rule in passwordRules)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 2),
            child: Row(
              children: [
                Icon(
                  rule.test(password)
                      ? Icons.check_circle
                      : Icons.circle_outlined,
                  size: 16,
                  color: rule.test(password)
                      ? Colors.greenAccent
                      : Colors.white38,
                ),
                const SizedBox(width: 8),
                Flexible(
                  child: Text(
                    rule.label,
                    style: TextStyle(
                      fontSize: 13,
                      color: rule.test(password)
                          ? Colors.white
                          : Colors.white54,
                    ),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}
