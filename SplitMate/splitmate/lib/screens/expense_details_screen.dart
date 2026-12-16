import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/expense.dart';
import '../utils/category_icon.dart';
import '../utils/format.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/dashboard_viewmodel.dart';
import '../widgets/member_avatar.dart';

class ExpenseDetailsScreen extends StatelessWidget {
  // The expense to show, passed in by whoever opens this screen
  final Expense expense;

  // Matches the Hero tag of the row that was tapped
  final String heroTag;

  const ExpenseDetailsScreen(
      {super.key, required this.expense, required this.heroTag});

  Future<void> _delete(BuildContext context) async {
    // Ask first, because a delete cannot be undone
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Delete expense?'),
        content: Text('"${expense.description}" will be removed.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: Text('Delete',
                style: TextStyle(color: Theme.of(context).colorScheme.error)),
          ),
        ],
      ),
    );

    if (confirmed != true || !context.mounted) return;

    // Get these before waiting, while the screen surely exists
    final data = context.read<DashboardViewModel>();
    final navigator = Navigator.of(context);
    final messenger = ScaffoldMessenger.of(context);

    final problem = await data.delete(expense.id);

    if (problem == null) {
      navigator.pop(); // back to the dashboard
    } else {
      messenger.showSnackBar(
        SnackBar(content: Text(problem)),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    // Only the person who paid may delete it
    final canDelete = context.watch<AuthViewModel>().user?.memberId ==
        expense.paidByMemberId;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Expense details'),
        actions: [
          if (canDelete)
            IconButton(
              icon: const Icon(Icons.delete_outline),
            tooltip: 'Delete',
            onPressed: () => _delete(context),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Center(
            child: Hero(
              tag: heroTag,
              child: Icon(
                  expense.settlement
                      ? Icons.payments
                      : categoryIcon(expense.description),
                  size: 72,
                  color: Theme.of(context).colorScheme.primary),
            ),
          ),
          Text(expense.description,
              style: const TextStyle(fontSize: 22)),
          Text(
            money(expense.amount),
            style: TextStyle(
              fontSize: 36,
              fontWeight: FontWeight.bold,
              color: Theme.of(context).colorScheme.primary,
            ),
          ),
          Text(
            'Paid by ${expense.paidByName} on '
            '${shortDate(expense.expenseDate)}',
            style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant),
          ),
          const SizedBox(height: 24),
          const Text('Shares',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
          for (final share in expense.shares)
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: MemberAvatar(
                  memberId: share.memberId, name: share.memberName),
              title: Text(share.memberName),
              trailing: Text(money(share.shareAmount)),
            ),
        ],
      ),
    );
  }
}
