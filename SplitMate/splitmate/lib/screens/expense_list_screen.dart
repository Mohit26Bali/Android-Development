import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../utils/category_icon.dart';
import '../utils/format.dart';
import '../viewmodels/dashboard_viewmodel.dart';
import '../widgets/empty_state.dart';
import '../widgets/error_retry.dart';
import '../widgets/home_navigation.dart';
import '../widgets/profile_button.dart';
import 'expense_details_screen.dart';

class ExpenseListScreen extends StatelessWidget {
  const ExpenseListScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final data = context.watch<DashboardViewModel>();

    return Scaffold(
      appBar: AppBar(
        leading: const HomeBackButton(),
        title: const Text('All expenses'),
        actions: const [ProfileButton()],
      ),
      body: _body(data),
    );
  }

  Widget _body(DashboardViewModel data) {
    if (data.loading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (data.error != null) {
      return ErrorRetry(message: data.error!, onRetry: data.load);
    }
    if (data.expenses.isEmpty) {
      return const Center(
        child: EmptyState(
          title: 'No expenses yet',
          hint: 'Add one from the Home tab.',
        ),
      );
    }

    // Builds only the rows that are visible on screen
    return ListView.separated(
      itemCount: data.expenses.length,
      separatorBuilder: (_, _) => const Divider(height: 1),
      itemBuilder: (context, index) {
        final expense = data.expenses[index];

        return ListTile(
          // the dashboard uses other tags, as both lists exist at once
          leading: Hero(
            tag: 'list-${expense.id}',
            child: Icon(
                expense.settlement
                    ? Icons.payments
                    : iconOf(expense.category),
                color: Theme.of(context).colorScheme.primary),
          ),
          title: Text(expense.description),
          subtitle: Text('Paid by ${expense.paidByName} · '
              '${shortDate(expense.expenseDate)}'),
          trailing: Text(money(expense.amount),
              style: const TextStyle(fontWeight: FontWeight.bold)),
          onTap: () => Navigator.push(
            context,
            MaterialPageRoute(
              builder: (_) => ExpenseDetailsScreen(
                  expense: expense, heroTag: 'list-${expense.id}'),
            ),
          ),
        );
      },
    );
  }
}
