import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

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
      length: 3,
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
              Tab(text: 'Customers'),
              Tab(text: 'Accounts'),
              Tab(text: 'Transactions'),
            ],
          ),
        ),
        body: admin.isLoading
            ? const Center(child: CircularProgressIndicator())
            : admin.error != null
            ? Center(child: Text(admin.error!))
            : TabBarView(
                children: [
                  _list([
                    for (final c in admin.customers)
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
                    for (final a in admin.accounts)
                      ListTile(
                        leading: const Icon(
                          Icons.account_balance,
                          color: AppColors.blue,
                        ),
                        title: Text(a.accountHolderName),
                        subtitle: Text(
                          '${a.accountNumber} · ${a.accountType} · ${a.status}',
                        ),
                        trailing: Text(
                          formatMoney(a.balance),
                          style: const TextStyle(color: AppColors.gold),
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
