import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/expense.dart';
import '../models/split_type.dart';
import '../utils/category_icon.dart';
import 'add_expense_screen.dart';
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

  // Opens the form filled in. When it is saved, closes this screen, which
  // would otherwise still show the old details.
  Future<void> _edit(BuildContext context) async {
    final navigator = Navigator.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final data = context.read<DashboardViewModel>();

    final saved = await navigator.push<Expense>(
      MaterialPageRoute(builder: (_) => AddExpenseScreen(editing: expense)),
    );
    if (saved == null) return; // the form was closed without saving

    await data.load(showSpinner: false);
    navigator.pop();
    messenger.showSnackBar(const SnackBar(content: Text('Expense updated')));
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
          // a payment cannot be edited: delete it and pay again
          if (canDelete && !expense.settlement)
            IconButton(
              icon: const Icon(Icons.edit_outlined),
              tooltip: 'Edit',
              onPressed: () => _edit(context),
            ),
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
                      : iconOf(expense.category),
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
          // what it was for
          if (!expense.settlement)
            Align(
              alignment: Alignment.centerLeft,
              child: Chip(
                avatar: Icon(iconOf(expense.category), size: 18),
                label: Text(expense.category.label),
              ),
            ),
          if (expense.edited)
            Text('Edited',
                style: TextStyle(
                    color: Theme.of(context).colorScheme.onSurfaceVariant)),
          if (expense.splitType != SplitType.equal && !expense.settlement)
            Text(expense.splitType.description,
                style: TextStyle(
                    color: Theme.of(context).colorScheme.onSurfaceVariant)),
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
