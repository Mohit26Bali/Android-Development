import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/beneficiary.dart';
import '../utils/format.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/beneficiary_viewmodel.dart';
import 'transfer_screen.dart';

/// Saved payees: tap one to pay them, or remove it.
class BeneficiariesScreen extends StatefulWidget {
  const BeneficiariesScreen({super.key});

  @override
  State<BeneficiariesScreen> createState() => _BeneficiariesScreenState();
}

class _BeneficiariesScreenState extends State<BeneficiariesScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    if (!mounted) return;
    final vm = context.read<BeneficiaryViewModel>();
    final auth = context.read<AuthViewModel>();
    final navigator = Navigator.of(context);

    await vm.load();
    if (vm.sessionExpired) {
      navigator.popUntil((route) => route.isFirst);
      await auth.logout();
    }
  }

  Future<void> _add() async {
    final result = await showDialog<(String, String)>(
      context: context,
      builder: (_) => const _AddPayeeDialog(),
    );
    if (result == null || !mounted) return;

    final messenger = ScaffoldMessenger.of(context);
    final failure = await context.read<BeneficiaryViewModel>().add(
      result.$1,
      result.$2,
    );
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(failure ?? 'Payee saved')));
  }

  Future<void> _remove(Beneficiary payee) async {
    final sure = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Remove payee?'),
        content: Text('${payee.nickname} will be removed from your list.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Remove'),
          ),
        ],
      ),
    );
    if (sure != true || !mounted) return;

    final messenger = ScaffoldMessenger.of(context);
    final failure = await context.read<BeneficiaryViewModel>().delete(
      payee.beneficiaryId,
    );
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(failure ?? 'Payee removed')));
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<BeneficiaryViewModel>();

    return Scaffold(
      appBar: AppBar(title: const Text('Saved Payees')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: vm.isSaving ? null : _add,
        icon: const Icon(Icons.person_add_alt),
        label: const Text('Add payee'),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(12, 12, 12, 90),
          children: [
            if (vm.isLoading && vm.beneficiaries.isEmpty)
              const Center(child: CircularProgressIndicator())
            else if (vm.error != null) ...[
              Text(vm.error!, textAlign: TextAlign.center),
              TextButton(onPressed: _load, child: const Text('Retry')),
            ] else if (vm.beneficiaries.isEmpty)
              const Padding(
                padding: EdgeInsets.all(32),
                child: Text(
                  'No saved payees yet.\nAdd one to pay them in two taps.',
                  textAlign: TextAlign.center,
                ),
              ),
            for (final payee in vm.beneficiaries)
              Card(
                child: ListTile(
                  leading: CircleAvatar(child: Text(initials(payee.nickname))),
                  title: Text(payee.nickname),
                  subtitle: Text(
                    '${payee.holderName}\n'
                    '${maskAccountNumber(payee.accountNumber)}',
                  ),
                  isThreeLine: true,
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) =>
                          TransferScreen(toAccountNumber: payee.accountNumber),
                    ),
                  ),
                  trailing: IconButton(
                    tooltip: 'Remove',
                    icon: const Icon(Icons.delete_outline),
                    onPressed: () => _remove(payee),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// The form for a new payee. It owns its text fields.
class _AddPayeeDialog extends StatefulWidget {
  const _AddPayeeDialog();

  @override
  State<_AddPayeeDialog> createState() => _AddPayeeDialogState();
}

class _AddPayeeDialogState extends State<_AddPayeeDialog> {
  final _formKey = GlobalKey<FormState>();
  final _number = TextEditingController();
  final _nickname = TextEditingController();

  @override
  void dispose() {
    _number.dispose();
    _nickname.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.read<BeneficiaryViewModel>();

    return AlertDialog(
      title: const Text('Add payee'),
      content: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextFormField(
              controller: _number,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: 'Account number'),
              validator: vm.checkAccountNumber,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _nickname,
              maxLength: 40,
              decoration: const InputDecoration(
                labelText: 'Nickname (optional)',
              ),
            ),
          ],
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
              Navigator.pop(context, (_number.text.trim(), _nickname.text.trim()));
            }
          },
          child: const Text('Save'),
        ),
      ],
    );
  }
}
