import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/bank_transaction.dart';
import '../theme.dart';
import '../utils/format.dart';
import '../viewmodels/account_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';

/// The statement of one account: red for money out, green for money in.
/// It can be filtered by direction, by dates and by a search word.
class HistoryScreen extends StatefulWidget {
  final int accountId;

  const HistoryScreen({super.key, required this.accountId});

  @override
  State<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends State<HistoryScreen> {
  final _search = TextEditingController();
  String? _type; // null = all, otherwise CREDIT or DEBIT
  DateTimeRange? _range;

  bool get _filtered =>
      _type != null || _range != null || _search.text.trim().isNotEmpty;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    if (!mounted) return;
    final accounts = context.read<AccountViewModel>();
    final auth = context.read<AuthViewModel>();
    final navigator = Navigator.of(context);

    await accounts.loadHistory(
      widget.accountId,
      type: _type,
      from: _range?.start,
      to: _range?.end,
      search: _search.text,
    );

    if (accounts.sessionExpired) {
      navigator.popUntil((route) => route.isFirst);
      await auth.logout();
    }
  }

  Future<void> _pickDates() async {
    final picked = await showDateRangePicker(
      context: context,
      firstDate: DateTime(2020),
      lastDate: DateTime.now(),
      initialDateRange: _range,
    );
    if (picked == null) return;
    setState(() => _range = picked);
    _load();
  }

  void _clear() {
    setState(() {
      _type = null;
      _range = null;
      _search.clear();
    });
    _load();
  }

  void _setType(String? type) {
    setState(() => _type = type);
    _load();
  }

  @override
  Widget build(BuildContext context) {
    final viewModel = context.watch<AccountViewModel>();

    return Scaffold(
      appBar: AppBar(title: const Text('Statement')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 4, 12, 0),
            child: TextField(
              controller: _search,
              textInputAction: TextInputAction.search,
              onSubmitted: (_) => _load(),
              decoration: InputDecoration(
                hintText: 'Search notes or account numbers',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _search.text.isEmpty
                    ? null
                    : IconButton(
                        tooltip: 'Clear search',
                        icon: const Icon(Icons.close),
                        onPressed: () {
                          _search.clear();
                          setState(() {});
                          _load();
                        },
                      ),
              ),
              onChanged: (_) => setState(() {}),
            ),
          ),
          SizedBox(
            height: 52,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              children: [
                if (_filtered) ...[
                  ActionChip(
                    avatar: const Icon(Icons.filter_alt_off, size: 18),
                    label: const Text('Clear'),
                    onPressed: _clear,
                  ),
                  const SizedBox(width: 8),
                ],
                ChoiceChip(
                  label: const Text('All'),
                  selected: _type == null,
                  onSelected: (_) => _setType(null),
                ),
                const SizedBox(width: 8),
                ChoiceChip(
                  label: const Text('Money in'),
                  selected: _type == 'CREDIT',
                  onSelected: (_) => _setType('CREDIT'),
                ),
                const SizedBox(width: 8),
                ChoiceChip(
                  label: const Text('Money out'),
                  selected: _type == 'DEBIT',
                  onSelected: (_) => _setType('DEBIT'),
                ),
                const SizedBox(width: 8),
                ActionChip(
                  avatar: const Icon(Icons.date_range, size: 18),
                  label: Text(
                    _range == null
                        ? 'Dates'
                        : '${formatDay(_range!.start)} - ${formatDay(_range!.end)}',
                  ),
                  onPressed: _pickDates,
                ),
              ],
            ),
          ),
          Expanded(
            child: RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.all(12),
                children: [
                  if (viewModel.isHistoryLoading)
                    const Center(child: CircularProgressIndicator())
                  else if (viewModel.historyError != null) ...[
                    Text(viewModel.historyError!, textAlign: TextAlign.center),
                    TextButton(onPressed: _load, child: const Text('Retry')),
                  ] else if (viewModel.history.isEmpty)
                    Padding(
                      padding: const EdgeInsets.all(32),
                      child: Text(
                        _filtered
                            ? 'Nothing matches these filters'
                            : 'No transactions yet',
                        textAlign: TextAlign.center,
                      ),
                    )
                  else
                    _Totals(viewModel.history),
                  for (final transaction in viewModel.history)
                    _TransactionTile(transaction),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Money in and out of the lines that are showing.
class _Totals extends StatelessWidget {
  final List<BankTransaction> lines;

  const _Totals(this.lines);

  @override
  Widget build(BuildContext context) {
    var moneyIn = 0.0;
    var moneyOut = 0.0;
    for (final t in lines) {
      if (t.isDebit) {
        moneyOut += t.amount;
      } else {
        moneyIn += t.amount;
      }
    }

    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          Expanded(child: _Total('Money in', moneyIn, AppColors.success)),
          const SizedBox(width: 8),
          Expanded(child: _Total('Money out', moneyOut, AppColors.danger)),
        ],
      ),
    );
  }
}

class _Total extends StatelessWidget {
  final String label;
  final double amount;
  final Color color;

  const _Total(this.label, this.amount, this.color);

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: const TextStyle(fontSize: 12)),
            const SizedBox(height: 4),
            FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(
                formatMoney(amount),
                style: TextStyle(
                  color: color,
                  fontSize: 17,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// ID, date, note, debit/credit, amount and status.
class _TransactionTile extends StatelessWidget {
  final BankTransaction transaction;

  const _TransactionTile(this.transaction);

  IconData get _icon => switch (transaction.kind) {
    'DEPOSIT' => Icons.add_card,
    'WITHDRAWAL' => Icons.payments_outlined,
    'CARD_PAYMENT' => Icons.credit_card,
    'FD_BOOKING' || 'FD_PAYOUT' => Icons.savings_outlined,
    'LOAN_DISBURSAL' || 'LOAN_PAYMENT' => Icons.request_quote_outlined,
    'BILL_PAYMENT' => Icons.receipt_outlined,
    'GOAL_DEPOSIT' || 'GOAL_WITHDRAWAL' => Icons.flag_outlined,
    _ => transaction.isDebit ? Icons.arrow_upward : Icons.arrow_downward,
  };

  @override
  Widget build(BuildContext context) {
    final debit = transaction.isDebit;
    final color = debit ? Colors.redAccent : Colors.greenAccent;
    final other = transaction.otherAccount;

    return Card(
      child: ListTile(
        leading: CircleAvatar(
          backgroundColor: color.withValues(alpha: 0.15),
          child: Icon(_icon, color: color),
        ),
        title: Text(transaction.title),
        subtitle: Text(
          '${formatDate(transaction.date)}\n'
          '${other == null ? '' : '${debit ? 'To' : 'From'} ${maskAccountNumber(other)} · '}'
          'ID ${transaction.transactionId}',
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
            Text(
              transaction.kindLabel,
              style: const TextStyle(fontSize: 11),
            ),
          ],
        ),
      ),
    );
  }
}
