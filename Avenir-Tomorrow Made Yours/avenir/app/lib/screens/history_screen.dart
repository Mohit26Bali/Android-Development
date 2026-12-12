import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/bank_transaction.dart';
import '../providers/account_provider.dart';
import '../providers/auth_provider.dart';
import '../utils/format.dart';

/// The transactions of one account: red for money out, green for money in.
class HistoryScreen extends StatefulWidget {
  final int accountId;

  const HistoryScreen({super.key, required this.accountId});

  @override
  State<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends State<HistoryScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    if (!mounted) return;
    final accounts = context.read<AccountProvider>();
    final auth = context.read<AuthProvider>();
    final navigator = Navigator.of(context);

    await accounts.loadHistory(widget.accountId);

    if (accounts.sessionExpired) {
      navigator.popUntil((route) => route.isFirst);
      await auth.logout();
    }
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<AccountProvider>();

    return Scaffold(
      appBar: AppBar(title: const Text('Transaction History')),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(12),
          children: [
            if (provider.isHistoryLoading)
              const Center(child: CircularProgressIndicator())
            else if (provider.historyError != null) ...[
              Text(provider.historyError!, textAlign: TextAlign.center),
              TextButton(onPressed: _load, child: const Text('Retry')),
            ] else if (provider.history.isEmpty)
              const Padding(
                padding: EdgeInsets.all(32),
                child: Text('No transactions yet', textAlign: TextAlign.center),
              ),
            for (final transaction in provider.history)
              _TransactionTile(transaction),
          ],
        ),
      ),
    );
  }
}

/// ID, date, description, debit/credit, amount and status.
class _TransactionTile extends StatelessWidget {
  final BankTransaction transaction;

  const _TransactionTile(this.transaction);

  @override
  Widget build(BuildContext context) {
    final debit = transaction.isDebit;
    final color = debit ? Colors.redAccent : Colors.greenAccent;

    return Card(
      child: ListTile(
        leading: CircleAvatar(
          backgroundColor: color.withValues(alpha: 0.15),
          child: Icon(
            debit ? Icons.arrow_upward : Icons.arrow_downward,
            color: color,
          ),
        ),
        title: Text(
          transaction.description.isEmpty
              ? 'Fund transfer'
              : transaction.description,
        ),
        subtitle: Text(
          '${formatDate(transaction.date)}\n'
          'ID ${transaction.transactionId} · ${transaction.status}',
        ),
        isThreeLine: true,
        trailing: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Text(
              '${debit ? '-' : '+'} ${formatMoney(transaction.amount)}',
              style: TextStyle(
                color: color,
                fontSize: 15,
                fontWeight: FontWeight.bold,
              ),
            ),
            Text(transaction.type ?? '', style: const TextStyle(fontSize: 11)),
          ],
        ),
      ),
    );
  }
}
