import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/loan.dart';
import '../models/loan_type.dart';
import '../theme.dart';
import '../utils/emi.dart';
import '../utils/format.dart';
import '../viewmodels/account_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/loan_viewmodel.dart';
import '../widgets/password_dialog.dart';

/// One kind of loan: an EMI calculator on top, then the customer's loans.
class LoansScreen extends StatefulWidget {
  final String initialType; // PERSONAL, HOME, CAR or EDUCATION

  const LoansScreen({super.key, this.initialType = 'PERSONAL'});

  @override
  State<LoansScreen> createState() => _LoansScreenState();
}

class _LoansScreenState extends State<LoansScreen> {
  double? _amount;
  double? _months;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    if (!mounted) return;
    final vm = context.read<LoanViewModel>();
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

  // The loan type the screen was opened for, once the types have arrived
  LoanType? _type(LoanViewModel vm) {
    for (final t in vm.types) {
      if (t.type == widget.initialType) return t;
    }
    return null;
  }

  // Ask which account receives the money, then apply
  Future<void> _apply(LoanType type, double amount, int months) async {
    final accounts = context.read<AccountViewModel>().activeAccounts;
    if (accounts.isEmpty) {
      _say('You need an active account first');
      return;
    }
    final accountId = await showModalBottomSheet<int>(
      context: context,
      backgroundColor: AppColors.card,
      builder: (sheetContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text('Pay the loan into which account?'),
            ),
            for (final a in accounts)
              ListTile(
                leading: const Icon(Icons.account_balance),
                title: Text(maskAccountNumber(a.accountNumber)),
                subtitle: Text(a.accountType),
                onTap: () => Navigator.pop(sheetContext, a.accountId),
              ),
          ],
        ),
      ),
    );
    if (accountId == null || !mounted) return;

    final vm = context.read<LoanViewModel>();
    final accountsVm = context.read<AccountViewModel>();
    final failure = await vm.apply(accountId, type.type, amount, months);
    if (failure == null) await accountsVm.loadAccounts();
    if (!mounted) return;
    _say(failure ?? '${type.label} approved. The money is in your account');
  }

  Future<void> _pay(Loan loan) async {
    final password = await showDialog<String>(
      context: context,
      builder: (_) => PasswordDialog(
        title: 'Pay installment',
        message:
            'Pay ${formatMoney(loan.emi)} from ${maskAccountNumber(loan.accountNumber)}?',
        actionLabel: 'Pay',
      ),
    );
    if (password == null || !mounted) return;

    final vm = context.read<LoanViewModel>();
    final accountsVm = context.read<AccountViewModel>();
    final failure = await vm.pay(loan, password);
    if (failure == null) await accountsVm.loadAccounts();
    if (!mounted) return;
    _say(failure ?? 'Installment paid');
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<LoanViewModel>();
    final type = _type(vm);

    return Scaffold(
      appBar: AppBar(title: Text(type?.label ?? 'Loans')),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            if (type != null) _calculator(vm, type),
            const SizedBox(height: 16),
            if (vm.isLoading && vm.loans.isEmpty)
              const Center(child: CircularProgressIndicator())
            else if (vm.error != null) ...[
              Text(vm.error!, textAlign: TextAlign.center),
              TextButton(onPressed: _load, child: const Text('Retry')),
            ] else if (vm.loans.isNotEmpty)
              const Text('Your loans', style: TextStyle(fontSize: 16)),
            for (final loan in vm.loans) _loanCard(vm, loan),
          ],
        ),
      ),
    );
  }

  Widget _calculator(LoanViewModel vm, LoanType type) {
    // Start in the middle of what this kind of loan allows
    final amount = (_amount ?? (type.minAmount + type.maxAmount) / 4)
        .clamp(type.minAmount, type.maxAmount);
    final months = (_months ?? (type.minMonths + type.maxMonths) / 2)
        .clamp(type.minMonths.toDouble(), type.maxMonths.toDouble());
    final n = months.round();
    final emi = Emi.monthly(amount, type.ratePercent, n);
    final total = emi * n;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(type.description, style: const TextStyle(color: Colors.white70)),
            const SizedBox(height: 4),
            Text('${type.ratePercent}% a year', style: const TextStyle(color: AppColors.gold)),
            const SizedBox(height: 12),
            Text('Amount: ${formatMoney(amount)}'),
            Slider(
              value: amount.toDouble(),
              min: type.minAmount,
              max: type.maxAmount,
              divisions: 100,
              label: formatMoney(amount),
              onChanged: (v) => setState(() => _amount = v),
            ),
            Text('Time: $n months'),
            Slider(
              value: months.toDouble(),
              min: type.minMonths.toDouble(),
              max: type.maxMonths.toDouble(),
              divisions: type.maxMonths - type.minMonths,
              label: '$n months',
              onChanged: (v) => setState(() => _months = v),
            ),
            const Divider(),
            Row(
              children: [
                const Expanded(child: Text('Monthly installment')),
                Text(
                  formatMoney(emi),
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.bold,
                    color: AppColors.gold,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 4),
            Row(
              children: [
                const Expanded(child: Text('Interest in all')),
                Text(formatMoney(total - amount)),
              ],
            ),
            Row(
              children: [
                const Expanded(child: Text('Total to pay back')),
                Text(formatMoney(total)),
              ],
            ),
            const SizedBox(height: 12),
            FilledButton(
              onPressed: vm.isBusy ? null : () => _apply(type, amount.toDouble(), n),
              child: const Text('APPLY FOR THIS LOAN'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _loanCard(LoanViewModel vm, Loan loan) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    formatMoney(loan.principal),
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
                Chip(label: Text(loan.isClosed ? 'PAID OFF' : 'ACTIVE')),
              ],
            ),
            Text(
              '${loan.typeLabel} · ${loan.months} months at ${loan.ratePercent}% · '
              '${formatMoney(loan.emi)} a month',
            ),
            const SizedBox(height: 8),
            LinearProgressIndicator(
              value: loan.paidInstallments / loan.months,
              minHeight: 8,
              borderRadius: BorderRadius.circular(4),
            ),
            const SizedBox(height: 6),
            Text(
              '${loan.paidInstallments} of ${loan.months} paid · '
              '${formatMoney(loan.remaining)} left',
              style: const TextStyle(fontSize: 12),
            ),
            if (!loan.isClosed)
              Align(
                alignment: Alignment.centerRight,
                child: TextButton(
                  onPressed: vm.isBusy ? null : () => _pay(loan),
                  child: const Text('Pay installment'),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
