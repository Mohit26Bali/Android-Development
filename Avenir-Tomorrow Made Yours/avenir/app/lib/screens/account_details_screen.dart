import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../viewmodels/account_viewmodel.dart';
import '../theme.dart';
import '../utils/format.dart';
import 'cash_screen.dart';
import 'history_screen.dart';
import 'transfer_screen.dart';

/// Everything about one account. It reads from AccountViewModel, so the
/// balance updates by itself after a transfer.
class AccountDetailsScreen extends StatelessWidget {
  final int accountId;

  const AccountDetailsScreen({super.key, required this.accountId});

  @override
  Widget build(BuildContext context) {
    final found = context.watch<AccountViewModel>().accountById(accountId);
    final matches = [?found];

    return Scaffold(
      appBar: AppBar(title: const Text('Account Details')),
      body: matches.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      children: [
                        const Text('Current balance'),
                        const SizedBox(height: 8),
                        Text(
                          formatMoney(matches.first.balance),
                          style: const TextStyle(
                            fontSize: 32,
                            fontWeight: FontWeight.bold,
                            color: AppColors.gold,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                Card(
                  child: Column(
                    children: [
                      // Shown in full here, so the owner can share it to receive money
                      _Detail('Account number', matches.first.accountNumber),
                      _Detail(
                        'Account holder',
                        matches.first.accountHolderName,
                      ),
                      _Detail('Account type', matches.first.accountType),
                      _Detail('Status', matches.first.status),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                FilledButton.icon(
                  onPressed: matches.first.status != 'ACTIVE'
                      ? null
                      : () => Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) =>
                                TransferScreen(fromAccountId: accountId),
                          ),
                        ),
                  icon: const Icon(Icons.swap_horiz),
                  label: const Text('Transfer from this account'),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: matches.first.status != 'ACTIVE'
                            ? null
                            : () => Navigator.of(context).push(
                                MaterialPageRoute(
                                  builder: (_) => CashScreen(accountId: accountId),
                                ),
                              ),
                        icon: const Icon(Icons.add_card),
                        label: const Text('Deposit'),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: matches.first.status != 'ACTIVE'
                            ? null
                            : () => Navigator.of(context).push(
                                MaterialPageRoute(
                                  builder: (_) => CashScreen(
                                    accountId: accountId,
                                    startWithWithdraw: true,
                                  ),
                                ),
                              ),
                        icon: const Icon(Icons.payments_outlined),
                        label: const Text('Withdraw'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => HistoryScreen(accountId: accountId),
                    ),
                  ),
                  icon: const Icon(Icons.receipt_long),
                  label: const Text('Statement'),
                ),
              ],
            ),
    );
  }
}

/// One "label: value" row.
class _Detail extends StatelessWidget {
  final String label;
  final String value;

  const _Detail(this.label, this.value);

  @override
  Widget build(BuildContext context) {
    return ListTile(
      title: Text(label, style: const TextStyle(color: AppColors.blue)),
      trailing: Text(value, style: const TextStyle(fontSize: 15)),
    );
  }
}
