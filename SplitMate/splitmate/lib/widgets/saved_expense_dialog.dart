import 'package:material_ui/material_ui.dart';

import '../models/expense.dart';
import '../utils/format.dart';
import 'member_avatar.dart';

// Confirms a saved expense, using the amounts the backend sent back
class SavedExpenseDialog extends StatelessWidget {
  final Expense expense;

  const SavedExpenseDialog({super.key, required this.expense});

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      icon: const Icon(Icons.check_circle, size: 48),
      title: const Text('Expense saved'),
      content: SingleChildScrollView(
        child: Column(
          children: [
            Text(money(expense.amount),
                style: const TextStyle(
                    fontSize: 28, fontWeight: FontWeight.bold)),
            Text('Paid by ${expense.paidByName} · '
                'split between ${expense.shares.length}'),
            const SizedBox(height: 12),
            for (final share in expense.shares)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Row(
                  children: [
                    MemberAvatar(
                        memberId: share.memberId, name: share.memberName),
                    const SizedBox(width: 8),
                    Expanded(child: Text(share.memberName)),
                    Text(money(share.shareAmount)),
                  ],
                ),
              ),
          ],
        ),
      ),
      actions: [
        FilledButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Done'),
        ),
      ],
    );
  }
}
