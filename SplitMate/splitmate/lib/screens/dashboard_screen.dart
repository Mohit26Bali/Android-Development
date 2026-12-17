import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/balance.dart';
import '../models/expense.dart';
import '../utils/app_colors.dart';
import '../utils/category_icon.dart';
import '../utils/format.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/dashboard_viewmodel.dart';
import '../widgets/balance_chip.dart';
import '../widgets/counting_money.dart';
import '../widgets/debts_list.dart';
import '../widgets/empty_state.dart';
import '../widgets/error_retry.dart';
import '../widgets/home_navigation.dart';
import '../widgets/member_avatar.dart';
import '../widgets/pay_dialog.dart';
import '../widgets/profile_button.dart';
import '../widgets/saved_expense_dialog.dart';
import 'add_expense_screen.dart';
import 'expense_details_screen.dart';

class DashboardScreen extends StatefulWidget {
  // Switches the bottom bar: 1 expenses, 2 balances, 3 members
  final void Function(int tab) onOpenTab;

  const DashboardScreen({super.key, required this.onOpenTab});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  // Runs once, when the screen is first created
  @override
  void initState() {
    super.initState();
    // Forget the last group's data before the first draw
    context.read<DashboardViewModel>().prepare();
    // Load after the first frame, when the screen is ready
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<DashboardViewModel>().load();
    });
  }

  // Opens the form, and reloads if an expense was saved
  Future<void> _addExpense() async {
    final data = context.read<DashboardViewModel>();

    final saved = await Navigator.push<Expense>(
      context,
      MaterialPageRoute(builder: (_) => const AddExpenseScreen()),
    );
    if (saved == null || !mounted) return; // the form was closed

    data.load(showSpinner: false);
    await showDialog<void>(
      context: context,
      builder: (_) => SavedExpenseDialog(expense: saved),
    );
  }

  // Asks how much to pay (part or all of the debt), then records it
  Future<void> _pay(double owed) async {
    final data = context.read<DashboardViewModel>();
    final messenger = ScaffoldMessenger.of(context);

    final amount = await showDialog<double>(
      context: context,
      // the payments you are asked to make, to show who the money goes to
      builder: (_) => PayDialog(
        owed: owed,
        payments: [
          for (final debt in data.debts)
            if (debt.fromMemberId == context.read<AuthViewModel>().user?.memberId)
              debt,
        ],
      ),
    );
    if (amount == null) return; // cancelled

    final problem = await data.pay(amount: amount);
    messenger.showSnackBar(
      SnackBar(content: Text(problem ?? 'Payment of ${money(amount)} recorded')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final data = context.watch<DashboardViewModel>();
    final auth = context.watch<AuthViewModel>();

    return Scaffold(
      appBar: AppBar(
        leading: const HomeBackButton(),
        title: Text(data.groupName.isEmpty ? 'SplitMate' : data.groupName),
        // your avatar opens the profile, which has Switch group and Log out
        actions: const [ProfileButton()],
      ),
      body: _body(data, auth.user?.memberId),
      // Shown only once the members have loaded, because the form needs them
      floatingActionButton: data.members.isEmpty
          ? null
          : FloatingActionButton.extended(
              // every floating button on a screen with tabs needs its own tag
              heroTag: 'add-expense',
              icon: const Icon(Icons.add),
              label: const Text('Add expense'),
              onPressed: _addExpense,
            ),
    );
  }

  // Loading, error or content
  Widget _body(DashboardViewModel data, int? myId) {
    if (data.loading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (data.error != null) {
      return ErrorRetry(message: data.error!, onRetry: data.load);
    }

    // Pull down to refresh
    return RefreshIndicator(
      onRefresh: data.load,
      child: ListView(
        // extra space at the bottom, so the button hides nothing
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 88),
        children: [
          for (final balance in data.balances)
            if (balance.memberId == myId) _myBalance(balance),
          _summary(data),
          const SizedBox(height: 16),
          _heading('Who pays whom'),
          DebtsList(debts: data.debts, myId: myId),
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(child: _heading('Balances')),
              TextButton(
                onPressed: () => widget.onOpenTab(2),
                child: const Text('View balances'),
              ),
            ],
          ),
          Card(
            child: Column(
              children: [
                for (final b in data.balances) _balanceRow(b, myId),
              ],
            ),
          ),
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(child: _heading('Recent expenses')),
              TextButton(
                onPressed: () => widget.onOpenTab(1),
                child: const Text('See all'),
              ),
            ],
          ),
          if (data.expenses.isEmpty)
            const EmptyState(
              title: 'No expenses yet',
              hint: 'Tap "Add expense" to record the first one.',
            )
          else
            Card(
              child: Column(
                children: [
                  for (final e in data.recentExpenses) _expenseRow(e),
                ],
              ),
            ),
        ],
      ),
    );
  }

  Widget _heading(String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 4),
      child: Text(
        text,
        style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
      ),
    );
  }

  // The big gradient card. Its colors say how you stand: teal when you get
  // money back, orange when you owe. Changes are animated, e.g. after paying.
  Widget _myBalance(Balance mine) {
    const speed = Duration(milliseconds: 300);
    final endColor = mine.balance > 0
        ? const Color(0xFF0F766E)
        : mine.balance < 0
            ? const Color(0xFF9A3412)
            : const Color(0xFF4C46B5);
    final status = mine.balance > 0
        ? 'You get back '
        : mine.balance < 0
            ? 'You owe '
            : 'You are settled up';
    const big = TextStyle(
        fontSize: 26, fontWeight: FontWeight.bold, color: Colors.white);

    return AnimatedContainer(
      duration: speed,
      margin: const EdgeInsets.symmetric(vertical: 4),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [AppColors.primary, endColor],
        ),
        borderRadius: BorderRadius.circular(18),
      ),
      child: Row(
        children: [
          const Icon(Icons.account_balance_wallet,
              size: 36, color: Colors.white),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Your balance',
                    style: TextStyle(color: Colors.white70)),
                // fades when the status changes; the amount counts
                AnimatedSwitcher(
                  duration: speed,
                  child: mine.balance == 0
                      ? Text(status, key: ValueKey(status), style: big)
                      : CountingMoney(
                          key: ValueKey(status),
                          prefix: status,
                          amount: mine.balance.abs(),
                          style: big,
                        ),
                ),
              ],
            ),
          ),
          // Only someone who owes money can pay
          if (mine.balance < 0)
            FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: AppColors.primary,
              ),
              onPressed: context.read<DashboardViewModel>().paying
                  ? null
                  : () => _pay(-mine.balance),
              child: const Text('Pay'),
            ),
        ],
      ),
    );
  }

  Widget _summary(DashboardViewModel data) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceAround,
          children: [
            // tap to see who is in the group
            Expanded(
              child: InkWell(
                onTap: () => widget.onOpenTab(3),
                child: _figure('${data.members.length}', 'Members ›'),
              ),
            ),
            Expanded(
              child: _figure(
                money(data.total),
                'Group total',
                number: CountingMoney(amount: data.total, style: _figureStyle),
              ),
            ),
            Expanded(child: _figure('${data.purchaseCount}', 'Expenses')),
          ],
        ),
      ),
    );
  }

  static const _figureStyle =
      TextStyle(fontSize: 18, fontWeight: FontWeight.bold);

  // "number" replaces the plain text when the figure is animated
  Widget _figure(String value, String label, {Widget? number}) {
    // scaleDown shrinks a long amount instead of cutting it off
    return Column(
      children: [
        FittedBox(
          fit: BoxFit.scaleDown,
          child: number ?? Text(value, style: _figureStyle),
        ),
        FittedBox(
          fit: BoxFit.scaleDown,
          child: Text(label,
              style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
        ),
      ],
    );
  }

  Widget _balanceRow(Balance balance, int? myId) {
    return ListTile(
      leading: MemberAvatar(
          memberId: balance.memberId, name: balance.memberName),
      title: Text(balance.memberId == myId
          ? '${balance.memberName} (You)'
          : balance.memberName),
      trailing: BalanceChip(balance: balance),
    );
  }

  Widget _expenseRow(Expense expense) {
    // the same tag on the details screen makes the icon fly there
    final tag = 'home-${expense.id}';

    return ListTile(
      leading: Hero(
        tag: tag,
        child: Icon(
            expense.settlement
                ? Icons.payments
                : iconOf(expense.category),
            color: Theme.of(context).colorScheme.primary),
      ),
      title: Text(expense.description),
      subtitle: Text(
          'Paid by ${expense.paidByName} · ${shortDate(expense.expenseDate)}'),
      trailing: Text(money(expense.amount),
          style: const TextStyle(fontWeight: FontWeight.bold)),
      onTap: () => Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => ExpenseDetailsScreen(expense: expense, heroTag: tag),
        ),
      ),
    );
  }

}
