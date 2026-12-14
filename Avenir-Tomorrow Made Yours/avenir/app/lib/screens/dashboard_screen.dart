import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/account.dart';
import '../viewmodels/account_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../theme.dart';
import '../utils/format.dart';
import 'account_details_screen.dart';
import 'history_screen.dart';
import 'transfer_screen.dart';

/// The customer's home: their name and accounts.
class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  @override
  void initState() {
    super.initState();
    // Load after the first frame has been drawn
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  // Fetch the accounts; an expired token sends the user back to login
  Future<void> _load() async {
    if (!mounted) return;
    final accounts = context.read<AccountViewModel>();
    final auth = context.read<AuthViewModel>();

    await accounts.loadAccounts();
    if (accounts.sessionExpired) await auth.logout();
  }

  Future<void> _logout() async {
    context.read<AccountViewModel>().clear();
    await context.read<AuthViewModel>().logout();
  }

  // Ask which type, create it on the server, then say how it went
  Future<void> _openAccount() async {
    final type = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: AppColors.card,
      builder: (sheetContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text('Which account would you like to open?'),
            ),
            ListTile(
              leading: const Icon(Icons.savings_outlined),
              title: const Text('Savings account'),
              onTap: () => Navigator.pop(sheetContext, 'SAVINGS'),
            ),
            ListTile(
              leading: const Icon(Icons.business_center_outlined),
              title: const Text('Current account'),
              onTap: () => Navigator.pop(sheetContext, 'CURRENT'),
            ),
          ],
        ),
      ),
    );
    if (type == null || !mounted) return;

    final accounts = context.read<AccountViewModel>();
    final auth = context.read<AuthViewModel>();
    final messenger = ScaffoldMessenger.of(context);

    final failure = await accounts.openAccount(type);
    if (accounts.sessionExpired) {
      await auth.logout();
      return;
    }
    messenger.showSnackBar(
      SnackBar(content: Text(failure ?? 'Your new account is open')),
    );
  }

  // History belongs to one account, so ask which when there are several
  Future<void> _openHistory(List<Account> accounts) async {
    var chosen = accounts.length == 1 ? accounts.first.accountId : null;

    chosen ??= await showModalBottomSheet<int>(
      context: context,
      backgroundColor: AppColors.card,
      builder: (sheetContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text('Choose an account'),
            ),
            for (final account in accounts)
              ListTile(
                leading: const Icon(Icons.account_balance),
                title: Text(maskAccountNumber(account.accountNumber)),
                subtitle: Text(account.accountType),
                onTap: () => Navigator.pop(sheetContext, account.accountId),
              ),
          ],
        ),
      ),
    );
    if (chosen == null || !mounted) return;

    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => HistoryScreen(accountId: chosen!)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthViewModel>().user;
    final viewModel = context.watch<AccountViewModel>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Avenir Bank'),
        actions: [
          IconButton(
            tooltip: 'Logout',
            onPressed: _logout,
            icon: const Icon(Icons.logout),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Text(
              'Welcome, ${user?.name ?? ''}',
              style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 16),
            if (viewModel.accounts.isNotEmpty) ...[
              _TotalBalanceCard(
                total: viewModel.totalBalance,
                count: viewModel.accounts.length,
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  _QuickAction(
                    icon: Icons.swap_horiz,
                    label: 'Transfer',
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const TransferScreen()),
                    ),
                  ),
                  const SizedBox(width: 12),
                  _QuickAction(
                    icon: Icons.receipt_long,
                    label: 'History',
                    onTap: () => _openHistory(viewModel.accounts),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              const Text('Your accounts', style: TextStyle(fontSize: 16)),
              const SizedBox(height: 8),
            ],
            if (viewModel.isLoading)
              const Center(child: CircularProgressIndicator()),
            if (viewModel.error != null) ...[
              Text(viewModel.error!, textAlign: TextAlign.center),
              TextButton(onPressed: _load, child: const Text('Retry')),
            ],
            for (final account in viewModel.accounts)
              _AccountCard(
                account: account,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) =>
                        AccountDetailsScreen(accountId: account.accountId),
                  ),
                ),
              ),

            // A registered customer may not have any account yet
            if (!viewModel.isLoading && viewModel.error == null) ...[
              if (viewModel.accounts.isEmpty)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 32),
                  child: Text(
                    'You do not have an account yet.',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 16),
                  ),
                ),
              OutlinedButton.icon(
                onPressed: viewModel.isOpening ? null : _openAccount,
                icon: const Icon(Icons.add),
                label: Text(
                  viewModel.isOpening ? 'Opening...' : 'Open New Account',
                ),
                style: OutlinedButton.styleFrom(
                  padding: const EdgeInsets.all(16),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// One account: type, masked number, balance and status.
class _AccountCard extends StatelessWidget {
  final Account account;
  final VoidCallback onTap;

  const _AccountCard({required this.account, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Text('${account.accountType} ACCOUNT'),
                  const Spacer(),
                  Text(
                    account.status,
                    style: TextStyle(
                      color: account.status == 'ACTIVE'
                          ? Colors.greenAccent
                          : Colors.redAccent,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                maskAccountNumber(account.accountNumber),
                style: const TextStyle(color: AppColors.blue),
              ),
              const SizedBox(height: 12),
              const Text('Available balance'),
              Text(
                formatMoney(account.balance),
                style: const TextStyle(
                  fontSize: 28,
                  fontWeight: FontWeight.bold,
                  color: AppColors.gold,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// The sum of all accounts, shown first.
class _TotalBalanceCard extends StatelessWidget {
  final double total;
  final int count;

  const _TotalBalanceCard({required this.total, required this.count});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.gold),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF16306E), AppColors.card],
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Total balance'),
          const SizedBox(height: 8),
          Text(
            formatMoney(total),
            style: const TextStyle(
              fontSize: 34,
              fontWeight: FontWeight.bold,
              color: AppColors.gold,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            count == 1 ? '1 account' : '$count accounts',
            style: const TextStyle(color: AppColors.blue),
          ),
        ],
      ),
    );
  }
}

/// A square button under the total balance.
class _QuickAction extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _QuickAction({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Card(
        margin: EdgeInsets.zero,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 16),
            child: Column(
              children: [
                Icon(icon, color: AppColors.gold, size: 30),
                const SizedBox(height: 8),
                Text(label),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
