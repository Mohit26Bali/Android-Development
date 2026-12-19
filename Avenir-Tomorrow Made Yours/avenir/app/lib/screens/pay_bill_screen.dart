import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/bill_category.dart';
import '../utils/format.dart';
import '../viewmodels/account_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/bill_viewmodel.dart';

/// Pay one kind of bill (electricity, water...) from one of your accounts.
class PayBillScreen extends StatefulWidget {
  final String categoryKey; // ELECTRICITY, WATER, MOBILE, INTERNET or TV

  const PayBillScreen({super.key, required this.categoryKey});

  @override
  State<PayBillScreen> createState() => _PayBillScreenState();
}

class _PayBillScreenState extends State<PayBillScreen> {
  final _formKey = GlobalKey<FormState>();
  final _reference = TextEditingController();
  final _amount = TextEditingController();
  final _password = TextEditingController();
  int? _accountId;
  String? _provider;
  String? _error;

  @override
  void initState() {
    super.initState();
    final active = context.read<AccountViewModel>().activeAccounts;
    _accountId = active.isEmpty ? null : active.first.accountId;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) context.read<BillViewModel>().load();
    });
  }

  @override
  void dispose() {
    _reference.dispose();
    _amount.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit(BillCategory category) async {
    if (!_formKey.currentState!.validate()) return;
    final bills = context.read<BillViewModel>();
    final accounts = context.read<AccountViewModel>();
    final auth = context.read<AuthViewModel>();
    final navigator = Navigator.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final amount = _amount.text.trim();

    setState(() => _error = null);
    final failure = await bills.pay(
      accountId: _accountId!,
      category: category,
      provider: _provider ?? category.providers.first,
      reference: _reference.text,
      amount: amount,
      password: _password.text,
    );

    if (bills.sessionExpired) {
      navigator.popUntil((route) => route.isFirst);
      await auth.logout();
      return;
    }
    if (failure != null) {
      if (mounted) setState(() => _error = failure);
      return;
    }
    await accounts.loadAccounts();
    navigator.pop();
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(
            '${category.label} bill of ${formatMoney(double.parse(amount))} paid',
          ),
        ),
      );
  }

  @override
  Widget build(BuildContext context) {
    final bills = context.watch<BillViewModel>();
    final accounts = context.watch<AccountViewModel>();
    final category = bills.byKey(widget.categoryKey);

    return Scaffold(
      appBar: AppBar(title: Text(category?.label ?? 'Pay a bill')),
      body: category == null
          ? Center(
              child: bills.error != null
                  ? Text(bills.error!)
                  : const CircularProgressIndicator(),
            )
          : Form(
              key: _formKey,
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    DropdownButtonFormField<String>(
                      initialValue: _provider ?? category.providers.first,
                      isExpanded: true,
                      decoration: const InputDecoration(labelText: 'Company'),
                      items: [
                        for (final p in category.providers)
                          DropdownMenuItem(value: p, child: Text(p)),
                      ],
                      onChanged: (p) => setState(() => _provider = p),
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _reference,
                      decoration: InputDecoration(labelText: category.referenceLabel),
                      validator: (v) =>
                          bills.checkReference(v, category.referenceLabel.toLowerCase()),
                    ),
                    const SizedBox(height: 16),
                    DropdownButtonFormField<int>(
                      initialValue: _accountId,
                      isExpanded: true,
                      decoration: const InputDecoration(labelText: 'Pay from'),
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
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _amount,
                      keyboardType: const TextInputType.numberWithOptions(decimal: true),
                      decoration: const InputDecoration(
                        labelText: 'Bill amount',
                        prefixText: '€ ',
                      ),
                      validator: (v) =>
                          bills.checkAmount(v, accounts.accountById(_accountId)?.balance),
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _password,
                      obscureText: true,
                      decoration: const InputDecoration(
                        labelText: 'Your password',
                        prefixIcon: Icon(Icons.lock_outline),
                      ),
                      validator: (v) =>
                          v == null || v.isEmpty ? 'Enter your password to confirm' : null,
                    ),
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
                      onPressed: bills.isBusy ? null : () => _submit(category),
                      child: bills.isBusy
                          ? const SizedBox(
                              height: 20,
                              width: 20,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : const Text('PAY BILL'),
                    ),
                  ],
                ),
              ),
            ),
    );
  }
}
