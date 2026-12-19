import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../viewmodels/account_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/beneficiary_viewmodel.dart';
import '../theme.dart';
import '../utils/format.dart';
import 'transfer_success_screen.dart';

/// The fund transfer form. The checks here help the user; the backend
/// checks everything again and has the final say.
class TransferScreen extends StatefulWidget {
  final int? fromAccountId; // preselected when opened from one account
  final String? toAccountNumber; // preselected when opened from a payee
  final bool ownAccountsOnly; // "between my accounts": choose, do not type

  const TransferScreen({
    super.key,
    this.fromAccountId,
    this.toAccountNumber,
    this.ownAccountsOnly = false,
  });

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
    _toAccount.text = widget.toAccountNumber ?? '';
    // for the payee picker, loaded once the first frame is drawn
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) context.read<BeneficiaryViewModel>().load();
    });

    final active = viewModel.activeAccounts;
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

  // Validate, ask the user to confirm, send, then show the result
  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;

    final toNumber = _toAccount.text.trim();
    final amount = _amount.text.trim();

    // Ask the user to confirm with their password
    final password = await showDialog<String>(
      context: context,
      builder: (_) => _ConfirmTransferDialog(
        amountText: formatMoney(double.parse(amount)),
        toNumber: toNumber,
      ),
    );
    if (password == null || !mounted) return;

    final accounts = context.read<AccountViewModel>();
    final auth = context.read<AuthViewModel>();
    final navigator = Navigator.of(context);

    final result = await accounts.transfer(
      fromAccountId: _fromId!,
      toAccountNumber: toNumber,
      amount: amount,
      description: _description.text.trim(),
      password: password,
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

  // Fill the account number from a saved payee
  Future<void> _pickPayee() async {
    final payees = context.read<BeneficiaryViewModel>().beneficiaries;
    if (payees.isEmpty) {
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(
          const SnackBar(content: Text('You have no saved payees yet')),
        );
      return;
    }
    final chosen = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: AppColors.card,
      builder: (sheetContext) => SafeArea(
        child: ListView(
          shrinkWrap: true,
          children: [
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text('Choose a payee'),
            ),
            for (final p in payees)
              ListTile(
                leading: CircleAvatar(child: Text(initials(p.nickname))),
                title: Text(p.nickname),
                subtitle: Text(maskAccountNumber(p.accountNumber)),
                onTap: () => Navigator.pop(sheetContext, p.accountNumber),
              ),
          ],
        ),
      ),
    );
    if (chosen != null) setState(() => _toAccount.text = chosen);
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
                  for (final a in viewModel.activeAccounts)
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
              if (widget.ownAccountsOnly)
                DropdownButtonFormField<String>(
                  key: ValueKey(_fromId), // start again when the source changes
                  isExpanded: true,
                  decoration: const InputDecoration(
                    labelText: 'To my account',
                    border: OutlineInputBorder(),
                  ),
                  items: [
                    for (final a in viewModel.activeAccounts)
                      if (a.accountId != _fromId)
                        DropdownMenuItem(
                          value: a.accountNumber,
                          child: Text(
                            '${maskAccountNumber(a.accountNumber)}  ${a.accountType}',
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                  ],
                  onChanged: (n) => _toAccount.text = n ?? '',
                  validator: (n) =>
                      n == null ? 'Choose the account to move money to' : null,
                )
              else ...[
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton.icon(
                    onPressed: _pickPayee,
                    icon: const Icon(Icons.bookmark_outline),
                    label: const Text('Choose a saved payee'),
                  ),
                ),
                TextFormField(
                  controller: _toAccount,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(
                    labelText: 'Beneficiary account number',
                    border: OutlineInputBorder(),
                  ),
                  validator: (value) =>
                      viewModel.checkDestination(value, _fromId),
                ),
              ],
              const SizedBox(height: 16),
              TextFormField(
                controller: _amount,
                keyboardType: const TextInputType.numberWithOptions(
                  decimal: true,
                ),
                decoration: const InputDecoration(
                  labelText: 'Amount',
                  prefixText: '€ ',
                  border: OutlineInputBorder(),
                ),
                validator: (value) => viewModel.checkAmount(value, _fromId),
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

/// Shows what is about to be sent and asks for the password.
/// It owns its text field, so the controller is disposed safely.
class _ConfirmTransferDialog extends StatefulWidget {
  final String amountText;
  final String toNumber;

  const _ConfirmTransferDialog({
    required this.amountText,
    required this.toNumber,
  });

  @override
  State<_ConfirmTransferDialog> createState() => _ConfirmTransferDialogState();
}

class _ConfirmTransferDialogState extends State<_ConfirmTransferDialog> {
  final _password = TextEditingController();
  bool _empty = false;

  @override
  void dispose() {
    _password.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Confirm transfer'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Send ${widget.amountText} to account ${widget.toNumber}?'),
          const SizedBox(height: 16),
          TextField(
            controller: _password,
            obscureText: true,
            autofocus: true,
            decoration: InputDecoration(
              labelText: 'Enter your password to confirm',
              errorText: _empty ? 'Password needed' : null,
            ),
          ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: () {
            if (_password.text.isEmpty) {
              setState(() => _empty = true);
              return;
            }
            Navigator.pop(context, _password.text);
          },
          child: const Text('Send'),
        ),
      ],
    );
  }
}
