import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/account.dart';
import '../models/admin_summary.dart';
import '../viewmodels/admin_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../theme.dart';
import '../utils/format.dart';

/// The admin's home: three read-only lists in tabs.
class AdminScreen extends StatefulWidget {
  const AdminScreen({super.key});

  @override
  State<AdminScreen> createState() => _AdminScreenState();
}

class _AdminScreenState extends State<AdminScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    if (!mounted) return;
    final admin = context.read<AdminViewModel>();
    final auth = context.read<AuthViewModel>();

    await admin.loadAll();
    if (admin.sessionExpired) await auth.logout();
  }

  Future<void> _logout() async {
    context.read<AdminViewModel>().clear();
    await context.read<AuthViewModel>().logout();
  }

  @override
  Widget build(BuildContext context) {
    final admin = context.watch<AdminViewModel>();

    return DefaultTabController(
      length: 4,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Avenir Admin'),
          actions: [
            IconButton(
              tooltip: 'Refresh',
              onPressed: _load,
              icon: const Icon(Icons.refresh),
            ),
            IconButton(
              tooltip: 'Logout',
              onPressed: _logout,
              icon: const Icon(Icons.logout),
            ),
          ],
          bottom: const TabBar(
            tabs: [
              Tab(text: 'Overview'),
              Tab(text: 'Customers'),
              Tab(text: 'Accounts'),
              Tab(text: 'Transactions'),
            ],
          ),
        ),
        body: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 8, 12, 0),
              child: TextField(
                onChanged: admin.setQuery,
                decoration: const InputDecoration(
                  hintText: 'Search by name, email or account number',
                  prefixIcon: Icon(Icons.search),
                ),
              ),
            ),
            Expanded(
              child: admin.isLoading
            ? const Center(child: CircularProgressIndicator())
            : admin.error != null
            ? Center(child: Text(admin.error!))
            : TabBarView(
                children: [
                  _Overview(admin.summary),
                  _list([
                    for (final c in admin.shownCustomers)
                      ListTile(
                        leading: const Icon(
                          Icons.person,
                          color: AppColors.blue,
                        ),
                        title: Text(c.name),
                        subtitle: Text(c.email),
                        trailing: Text('ID ${c.customerId}'),
                      ),
                  ], 'No customers'),
                  _list([
                    for (final a in admin.shownAccounts)
                      ListTile(
                        leading: const Icon(
                          Icons.account_balance,
                          color: AppColors.blue,
                        ),
                        title: Text(a.accountHolderName),
                        subtitle: Text(
                          '${a.accountNumber} · ${a.accountType} · ${a.status}',
                        ),
                        trailing: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              formatMoney(a.balance),
                              style: const TextStyle(color: AppColors.gold),
                            ),
                            IconButton(
                              tooltip: a.status == 'ACTIVE'
                                  ? 'Block account'
                                  : 'Unblock account',
                              icon: Icon(
                                a.status == 'ACTIVE'
                                    ? Icons.block
                                    : Icons.lock_open,
                                color: a.status == 'ACTIVE'
                                    ? Colors.redAccent
                                    : Colors.greenAccent,
                              ),
                              onPressed: () => _toggleBlock(a),
                            ),
                          ],
                        ),
                      ),
                  ], 'No accounts'),
                  _list([
                    for (final t in admin.transactions)
                      ListTile(
                        leading: const Icon(
                          Icons.swap_horiz,
                          color: AppColors.blue,
                        ),
                        title: Text(
                          '${maskAccountNumber(admin.accountNumberOf(t.fromAccountId))}'
                          '  →  '
                          '${maskAccountNumber(admin.accountNumberOf(t.toAccountId))}',
                        ),
                        subtitle: Text(
                          '${formatDate(t.date)}\n'
                          'ID ${t.transactionId} · ${t.status}',
                        ),
                        isThreeLine: true,
                        trailing: Text(
                          formatMoney(t.amount),
                          style: const TextStyle(color: AppColors.gold),
                        ),
                      ),
                  ], 'No transactions yet'),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  // Block or unblock after the admin confirms
  Future<void> _toggleBlock(Account account) async {
    final block = account.status == 'ACTIVE';
    final sure = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(block ? 'Block this account?' : 'Unblock this account?'),
        content: Text(
          block
              ? '${account.accountHolderName} will not be able to send, '
                    'receive or pay until it is unblocked.'
              : '${account.accountHolderName} will be able to use the '
                    'account again.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: Text(block ? 'Block' : 'Unblock'),
          ),
        ],
      ),
    );
    if (sure != true || !mounted) return;

    final admin = context.read<AdminViewModel>();
    final messenger = ScaffoldMessenger.of(context);
    final failure = await admin.setBlocked(account, block);
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(
            failure ?? (block ? 'Account blocked' : 'Account unblocked'),
          ),
        ),
      );
  }

  // One tab: a list of cards, or a message when it is empty
  Widget _list(List<Widget> tiles, String emptyText) {
    if (tiles.isEmpty) return Center(child: Text(emptyText));
    return ListView(
      padding: const EdgeInsets.all(12),
      children: [for (final tile in tiles) Card(child: tile)],
    );
  }
}

/// The bank in numbers.
class _Overview extends StatelessWidget {
  final AdminSummary? summary;

  const _Overview(this.summary);

  @override
  Widget build(BuildContext context) {
    final s = summary;
    if (s == null) return const Center(child: Text('No data'));

    Widget tile(String label, String value, IconData icon) => Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: AppColors.gold),
            const SizedBox(height: 8),
            FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(
                value,
                style: const TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            Text(label, style: const TextStyle(fontSize: 12)),
          ],
        ),
      ),
    );

    return GridView.count(
      crossAxisCount: 2,
      padding: const EdgeInsets.all(12),
      mainAxisSpacing: 12,
      crossAxisSpacing: 12,
      childAspectRatio: 1.25,
      children: [
        tile('Customers', '${s.customers}', Icons.people_outline),
        tile('Accounts', '${s.accounts}', Icons.account_balance_outlined),
        tile('Total deposits', formatMoney(s.totalDeposits), Icons.savings_outlined),
        tile('Blocked accounts', '${s.blockedAccounts}', Icons.block),
        tile('Transactions', '${s.transactions}', Icons.swap_horiz),
        tile('Today', '${s.transactionsToday}', Icons.today_outlined),
      ],
    );
  }
}
