import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/term_deposit.dart';
import '../theme.dart';
import '../utils/emi.dart';
import '../utils/format.dart';
import '../viewmodels/account_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/deposit_viewmodel.dart';

/// Fixed deposits: lock money for a term and earn a fixed rate.
class DepositsScreen extends StatefulWidget {
  const DepositsScreen({super.key});

  @override
  State<DepositsScreen> createState() => _DepositsScreenState();
}

class _DepositsScreenState extends State<DepositsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    if (!mounted) return;
    final vm = context.read<DepositViewModel>();
    final auth = context.read<AuthViewModel>();
    final navigator = Navigator.of(context);

    await vm.load();
    if (vm.sessionExpired) {
      navigator.popUntil((route) => route.isFirst);
      await auth.logout();
    }
  }

  void _say(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> _open() async {
    final result = await showDialog<(int, String, int, String)>(
      context: context,
      builder: (_) => const _OpenDepositDialog(),
    );
    if (result == null || !mounted) return;

    final vm = context.read<DepositViewModel>();
    final accounts = context.read<AccountViewModel>();
    final failure = await vm.open(result.$1, result.$2, result.$3, result.$4);
    if (failure == null) await accounts.loadAccounts();
    if (!mounted) return;
    _say(failure ?? 'Fixed deposit opened');
  }

  Future<void> _close(TermDeposit deposit) async {
    final sure = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Close this deposit?'),
        content: Text(
          deposit.isMatured
              ? 'You will receive ${formatMoney(deposit.maturityAmount)}, '
                    'the money and its interest.'
              : 'It has not matured yet. If you close it now you get back '
                    '${formatMoney(deposit.principal)} and no interest.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Keep it'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Close deposit'),
          ),
        ],
      ),
    );
    if (sure != true || !mounted) return;

    final vm = context.read<DepositViewModel>();
    final accounts = context.read<AccountViewModel>();
    final failure = await vm.close(deposit);
    if (failure == null) await accounts.loadAccounts();
    if (!mounted) return;
    _say(failure ?? 'Deposit closed');
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<DepositViewModel>();

    return Scaffold(
      appBar: AppBar(title: const Text('Fixed Deposits')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: vm.isBusy ? null : _open,
        icon: const Icon(Icons.add),
        label: const Text('New deposit'),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(12, 12, 12, 90),
          children: [
            if (vm.rates.isNotEmpty)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Wrap(
                    spacing: 18,
                    runSpacing: 6,
                    children: [
                      for (final r in vm.rates)
                        Text('${r.months} months: ${r.ratePercent}%'),
                    ],
                  ),
                ),
              ),
            if (vm.isLoading && vm.deposits.isEmpty)
              const Center(child: CircularProgressIndicator())
            else if (vm.error != null) ...[
              Text(vm.error!, textAlign: TextAlign.center),
              TextButton(onPressed: _load, child: const Text('Retry')),
            ] else if (vm.deposits.isEmpty)
              const Padding(
                padding: EdgeInsets.all(32),
                child: Text(
                  'No fixed deposits yet.\nLock money away and watch it grow.',
                  textAlign: TextAlign.center,
                ),
              ),
            for (final d in vm.deposits)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              formatMoney(d.principal),
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 22,
                                fontWeight: FontWeight.bold,
                                color: AppColors.gold,
                              ),
                            ),
                          ),
                          Chip(
                            label: Text(
                              d.isClosed
                                  ? 'CLOSED'
                                  : d.isMatured
                                  ? 'MATURED'
                                  : 'ACTIVE',
                            ),
                          ),
                        ],
                      ),
                      Text(
                        '${d.months} months at ${d.ratePercent}% · '
                        'from ${maskAccountNumber(d.accountNumber)}',
                      ),
                      const SizedBox(height: 6),
                      Text(
                        d.isClosed
                            ? 'Paid out ${formatMoney(d.payoutAmount ?? 0)}'
                            : 'Pays ${formatMoney(d.maturityAmount)} on '
                                  '${formatDay(d.maturityDate)} ${d.maturityDate.year}',
                      ),
                      if (!d.isClosed)
                        Align(
                          alignment: Alignment.centerRight,
                          child: TextButton(
                            onPressed: vm.isBusy ? null : () => _close(d),
                            child: Text(
                              d.isMatured ? 'Collect' : 'Close early',
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// The new-deposit form with a live "you will get" line. Owns its fields.
class _OpenDepositDialog extends StatefulWidget {
  const _OpenDepositDialog();

  @override
  State<_OpenDepositDialog> createState() => _OpenDepositDialogState();
}

class _OpenDepositDialogState extends State<_OpenDepositDialog> {
  final _formKey = GlobalKey<FormState>();
  final _amount = TextEditingController();
  final _password = TextEditingController();
  int? _accountId;
  int _months = 12;

  @override
  void initState() {
    super.initState();
    final active = context.read<AccountViewModel>().activeAccounts;
    _accountId = active.isEmpty ? null : active.first.accountId;
    _amount.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _amount.dispose();
    _password.dispose();
    super.dispose();
  }

  double _rate(DepositViewModel vm) {
    for (final r in vm.rates) {
      if (r.months == _months) return r.ratePercent;
    }
    return 0;
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.read<DepositViewModel>();
    final accounts = context.read<AccountViewModel>();
    final amount = double.tryParse(_amount.text.trim());

    return AlertDialog(
      title: const Text('New fixed deposit'),
      content: Form(
        key: _formKey,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              DropdownButtonFormField<int>(
                initialValue: _accountId,
                isExpanded: true,
                decoration: const InputDecoration(labelText: 'From account'),
                items: [
                  for (final a in accounts.activeAccounts)
                    DropdownMenuItem(
                      value: a.accountId,
                      child: Text(
                        '${maskAccountNumber(a.accountNumber)}  ${formatMoney(a.balance)}',
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                ],
                onChanged: (id) => setState(() => _accountId = id),
                validator: (id) => id == null ? 'Choose an account' : null,
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<int>(
                initialValue: _months,
                isExpanded: true,
                decoration: const InputDecoration(labelText: 'Term'),
                items: [
                  for (final r in vm.rates)
                    DropdownMenuItem(
                      value: r.months,
                      child: Text('${r.months} months · ${r.ratePercent}%'),
                    ),
                ],
                onChanged: (m) => setState(() => _months = m ?? 12),
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _amount,
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                decoration: const InputDecoration(
                  labelText: 'Amount',
                  prefixText: '€ ',
                ),
                validator: (v) => vm.checkAmount(
                  v,
                  accounts.accountById(_accountId)?.balance,
                ),
              ),
              if (amount != null && amount >= 1000)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(
                    'You will get ${formatMoney(Emi.maturity(amount, _rate(vm), _months))} '
                    'after $_months months',
                    style: const TextStyle(color: AppColors.success),
                  ),
                ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _password,
                obscureText: true,
                decoration: const InputDecoration(labelText: 'Your password'),
                validator: (v) =>
                    v == null || v.isEmpty ? 'Enter your password' : null,
              ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: () {
            if (_formKey.currentState!.validate()) {
              Navigator.pop(context, (
                _accountId!,
                _amount.text.trim(),
                _months,
                _password.text,
              ));
            }
          },
          child: const Text('Open'),
        ),
      ],
    );
  }
}
