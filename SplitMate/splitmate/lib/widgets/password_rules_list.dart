import 'package:material_ui/material_ui.dart';

import '../utils/app_colors.dart';
import '../utils/password_rules.dart';

// A checklist that ticks off each rule as the password is typed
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
                  rule.isMet(password)
                      ? Icons.check_circle
                      : Icons.radio_button_unchecked,
                  size: 18,
                  color: rule.isMet(password)
                      ? AppColors.successText
                      : AppColors.textSecondary,
                ),
                const SizedBox(width: 8),
                // Expanded lets a long rule wrap instead of running off the screen
                Expanded(
                  child: Text(rule.label,
                      style: TextStyle(
                        color: rule.isMet(password)
                            ? AppColors.successText
                            : AppColors.textSecondary,
                      )),
                ),
              ],
            ),
          ),
      ],
    );
  }
}
