import 'package:material_ui/material_ui.dart';

import '../models/balance.dart';
import '../utils/app_colors.dart';

// Green for "gets back", red for "owes", grey when settled
Color balanceColor(BuildContext context, double balance) {
  if (balance > 0) return AppColors.successText;
  if (balance < 0) return Theme.of(context).colorScheme.error;
  return Theme.of(context).colorScheme.onSurfaceVariant;
}

// The balance wording in a small colored pill
class BalanceChip extends StatelessWidget {
  final Balance balance;

  const BalanceChip({super.key, required this.balance});

  @override
  Widget build(BuildContext context) {
    final color = balanceColor(context, balance.balance);

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(balance.label,
          style: TextStyle(color: color, fontWeight: FontWeight.bold)),
    );
  }
}
