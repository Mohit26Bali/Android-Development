import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../utils/format.dart';
import '../viewmodels/account_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';

/// Add money to an account, or take money out of it.
class CashScreen extends StatefulWidget {
  final int? accountId; // preselected when opened from one account
  final bool startWithWithdraw;

  const CashScreen({
    super.key,
    this.accountId,
    this.startWithWithdraw = false,
  });

  @override
  State<CashScreen> createState() => _CashScreenState();
}

class _CashScreenState extends State<CashScreen> {
  final _formKey = GlobalKey<FormState>();
  final _amount = TextEditingController();
  final _description = TextEditingController();
  final _password = TextEditingController();
  late bool _deposit = !widget.startWithWithdraw;
  int? _accountId;
  String? _error;

  @override
  void initState() {
    super.initState();
    final active = context.read<AccountViewModel>().activeAccounts;
    _accountId =
        widget.accountId ?? (active.isEmpty ? null : active.first.accountId);
  }

  @override
  void dispose() {
    _amount.dispose();
    _description.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    final accounts = context.read<AccountViewModel>();
    final auth = context.read<AuthViewModel>();
    final navigator = Navigator.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final amount = _amount.text.trim();

    setState(() => _error = null);
    final failure = await accounts.moveCash(
      deposit: _deposit,
      accountId: _accountId!,
      amount: amount,
      description: _description.text.trim(),
      password: _password.text,
    );

    if (accounts.sessionExpired) {
      navigator.popUntil((route) => route.isFirst);
      await auth.logout();
      return;
    }
    if (failure != null) {
      if (mounted) setState(() => _error = failure);
      return;
    }
    navigator.pop();
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(
            _deposit
                ? '${formatMoney(double.parse(amount))} added to your account'
                : '${formatMoney(double.parse(amount))} withdrawn',
          ),
        ),
      );
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<AccountViewModel>();

    return Scaffold(
      appBar: AppBar(title: const Text('Deposit & Withdraw')),
      body: Form(
        key: _formKey,
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              SegmentedButton<bool>(
                segments: const [
                  ButtonSegment(
                    value: true,
                    label: Text('Deposit'),
                    icon: Icon(Icons.add_circle_outline),
                  ),
                  ButtonSegment(
                    value: false,
                    label: Text('Withdraw'),
                    icon: Icon(Icons.remove_circle_outline),
                  ),
                ],
                selected: {_deposit},
                onSelectionChanged: (s) => setState(() {
                  _deposit = s.first;
                  _error = null;
                }),
              ),
              const SizedBox(height: 20),
              DropdownButtonFormField<int>(
                initialValue: _accountId,
                isExpanded: true,
                decoration: const InputDecoration(labelText: 'Account'),
                items: [
                  for (final a in vm.activeAccounts)
                    DropdownMenuItem(
                      value: a.accountId,
                      child: Text(
                        '${maskAccountNumber(a.accountNumber)}  '
                        '${formatMoney(a.balance)}',
                      ),
                    ),
                ],
                onChanged: (id) => setState(() => _accountId = id),
                validator: (id) => id == null ? 'Choose an account' : null,
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _amount,
                keyboardType: const TextInputType.numberWithOptions(
                  decimal: true,
                ),
                decoration: const InputDecoration(
                  labelText: 'Amount',
                  prefixText: '€ ',
                ),
                validator: (value) {
                  if (_deposit) return vm.checkPositiveAmount(value);
                  return vm.checkAmount(value, _accountId);
                },
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _description,
                maxLength: 100,
                decoration: const InputDecoration(
                  labelText: 'Note (optional)',
                ),
              ),
              if (!_deposit) ...[
                const SizedBox(height: 8),
                TextFormField(
                  controller: _password,
                  obscureText: true,
                  decoration: const InputDecoration(
                    labelText: 'Your password',
                    prefixIcon: Icon(Icons.lock_outline),
                  ),
                  validator: (v) => v == null || v.isEmpty
                      ? 'Enter your password to confirm'
                      : null,
                ),
              ],
              const SizedBox(height: 16),
              if (_error != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 16),
                  child: Text(
                    _error!,
                    textAlign: TextAlign.center,
                    style: const TextStyle(color: Colors.redAccent),
                  ),
                ),
              FilledButton(
                onPressed: vm.isTransferring ? null : _submit,
                child: vm.isTransferring
                    ? const SizedBox(
                        height: 20,
                        width: 20,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : Text(_deposit ? 'ADD MONEY' : 'WITHDRAW'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
