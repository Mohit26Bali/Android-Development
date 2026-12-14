import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/account.dart';
import '../viewmodels/account_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../utils/format.dart';
import 'transfer_success_screen.dart';

/// The fund transfer form. The checks here help the user; the backend
/// checks everything again and has the final say.
class TransferScreen extends StatefulWidget {
  final int? fromAccountId; // preselected when opened from one account

  const TransferScreen({super.key, this.fromAccountId});

  @override
  State<TransferScreen> createState() => _TransferScreenState();
}

class _TransferScreenState extends State<TransferScreen> {
  final _formKey = GlobalKey<FormState>();
  final _toAccount = TextEditingController();
  final _amount = TextEditingController();
  final _description = TextEditingController();
  int? _fromId;

  @override
  void initState() {
    super.initState();
    final viewModel = context.read<AccountViewModel>();
    viewModel.clearTransferError();

    final active = viewModel.accounts.where((a) => a.status == 'ACTIVE');
    _fromId =
        widget.fromAccountId ??
        (active.isEmpty ? null : active.first.accountId);
  }

  @override
  void dispose() {
    _toAccount.dispose();
    _amount.dispose();
    _description.dispose();
    super.dispose();
  }

  Account? get _source {
    for (final a in context.read<AccountViewModel>().accounts) {
      if (a.accountId == _fromId) return a;
    }
    return null;
  }

  // Different from the source account
  String? _checkDestination(String? value) {
    final number = value?.trim() ?? '';
    if (number.isEmpty) return 'Enter the beneficiary account number';
    if (number == _source?.accountNumber) {
      return 'Source and destination must be different';
    }
    return null;
  }

  // Positive, at most 2 decimals, not more than the balance on screen
  String? _checkAmount(String? value) {
    final text = value?.trim() ?? '';
    final amount = double.tryParse(text);
    if (amount == null || amount <= 0) return 'Enter an amount above zero';
    if (!RegExp(r'^\d+(\.\d{1,2})?$').hasMatch(text)) {
      return 'Use at most 2 decimal places';
    }
    if (amount > (_source?.balance ?? 0)) return 'Insufficient balance';
    return null;
  }

  // Validate, ask the user to confirm, send, then show the result
  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;

    final toNumber = _toAccount.text.trim();
    final amount = _amount.text.trim();

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Confirm transfer'),
        content: Text(
          'Send ${formatMoney(double.parse(amount))} '
          'to account $toNumber?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Send'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;

    final accounts = context.read<AccountViewModel>();
    final auth = context.read<AuthViewModel>();
    final navigator = Navigator.of(context);

    final result = await accounts.transfer(
      fromAccountId: _fromId!,
      toAccountNumber: toNumber,
      amount: amount,
      description: _description.text.trim(),
    );

    if (accounts.sessionExpired) {
      // Close this screen first, so the login screen is visible
      navigator.popUntil((route) => route.isFirst);
      await auth.logout();
    } else if (result != null && mounted) {
      navigator.pushReplacement(
        MaterialPageRoute(
          builder: (_) =>
              TransferSuccessScreen(result: result, toAccountNumber: toNumber),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final viewModel = context.watch<AccountViewModel>();

    return Scaffold(
      appBar: AppBar(title: const Text('Transfer Money')),
      body: Form(
        key: _formKey,
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              DropdownButtonFormField<int>(
                initialValue: _fromId,
                isExpanded: true,
                decoration: const InputDecoration(
                  labelText: 'From account',
                  border: OutlineInputBorder(),
                ),
                items: [
                  for (final a in viewModel.accounts)
                    if (a.status == 'ACTIVE')
                      DropdownMenuItem(
                        value: a.accountId,
                        child: Text(
                          '${maskAccountNumber(a.accountNumber)}  '
                          '${formatMoney(a.balance)}',
                        ),
                      ),
                ],
                onChanged: (id) => setState(() => _fromId = id),
                validator: (id) => id == null ? 'Choose an account' : null,
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _toAccount,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(
                  labelText: 'Beneficiary account number',
                  border: OutlineInputBorder(),
                ),
                validator: _checkDestination,
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _amount,
                keyboardType: const TextInputType.numberWithOptions(
                  decimal: true,
                ),
                decoration: const InputDecoration(
                  labelText: 'Amount',
                  prefixText: '₹ ',
                  border: OutlineInputBorder(),
                ),
                validator: _checkAmount,
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _description,
                maxLength: 100,
                decoration: const InputDecoration(
                  labelText: 'Description (optional)',
                  border: OutlineInputBorder(),
                ),
              ),
              if (viewModel.transferError != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 16),
                  child: Text(
                    viewModel.transferError!,
                    textAlign: TextAlign.center,
                    style: const TextStyle(color: Colors.redAccent),
                  ),
                ),
              FilledButton(
                // Disabled while sending, so it cannot be sent twice
                onPressed: viewModel.isTransferring ? null : _submit,
                style: FilledButton.styleFrom(
                  padding: const EdgeInsets.all(16),
                ),
                child: viewModel.isTransferring
                    ? const SizedBox(
                        height: 20,
                        width: 20,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Text('TRANSFER'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
