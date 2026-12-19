import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/bank_card.dart';
import '../theme.dart';
import '../utils/format.dart';
import '../viewmodels/account_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/card_viewmodel.dart';
import '../widgets/profile_button.dart';

/// The customer's debit cards: freeze, limits, online payments, a test purchase.
class CardsScreen extends StatefulWidget {
  const CardsScreen({super.key});

  @override
  State<CardsScreen> createState() => _CardsScreenState();
}

class _CardsScreenState extends State<CardsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    if (!mounted) return;
    final vm = context.read<CardViewModel>();
    final auth = context.read<AuthViewModel>();

    await vm.load();
    if (vm.sessionExpired) await auth.logout();
  }

  void _say(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> _toggleFreeze(BankCard card) async {
    final failure = await context.read<CardViewModel>().setFrozen(
      card,
      !card.isFrozen,
    );
    if (!mounted) return;
    _say(failure ?? (card.isFrozen ? 'Card unfrozen' : 'Card frozen'));
  }

  Future<void> _editSettings(BankCard card) async {
    final result = await showDialog<(bool, String)>(
      context: context,
      builder: (_) => _SettingsDialog(card: card),
    );
    if (result == null || !mounted) return;

    final failure = await context.read<CardViewModel>().saveSettings(
      card,
      result.$1,
      result.$2,
    );
    if (!mounted) return;
    _say(failure ?? 'Card settings saved');
  }

  Future<void> _purchase(BankCard card) async {
    final result = await showDialog<(String, String, bool)>(
      context: context,
      builder: (_) => const _PurchaseDialog(),
    );
    if (result == null || !mounted) return;

    final cards = context.read<CardViewModel>();
    final accounts = context.read<AccountViewModel>();
    final failure = await cards.pay(card, result.$1, result.$2, result.$3);
    if (failure == null) await accounts.loadAccounts();
    if (!mounted) return;
    _say(failure ?? 'Paid ${formatMoney(double.parse(result.$2))} to ${result.$1}');
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<CardViewModel>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('My Cards'),
        actions: const [ProfileButton()],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            if (vm.isLoading && vm.cards.isEmpty)
              const Center(child: CircularProgressIndicator())
            else if (vm.error != null) ...[
              Text(vm.error!, textAlign: TextAlign.center),
              TextButton(onPressed: _load, child: const Text('Retry')),
            ] else if (vm.cards.isEmpty)
              const Padding(
                padding: EdgeInsets.all(32),
                child: Text(
                  'You have no cards yet.\nOpen an account and its card appears here.',
                  textAlign: TextAlign.center,
                ),
              ),
            for (final card in vm.cards) ...[
              _CardFace(card: card),
              const SizedBox(height: 8),
              _SpendBar(card: card),
              const SizedBox(height: 4),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: vm.isBusy ? null : () => _toggleFreeze(card),
                      icon: Icon(
                        card.isFrozen ? Icons.lock_open : Icons.ac_unit,
                      ),
                      label: Text(card.isFrozen ? 'Unfreeze' : 'Freeze'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: vm.isBusy ? null : () => _editSettings(card),
                      icon: const Icon(Icons.tune),
                      label: const Text('Limits'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: vm.isBusy ? null : () => _purchase(card),
                      icon: const Icon(Icons.shopping_bag_outlined),
                      label: const Text('Pay'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 28),
            ],
          ],
        ),
      ),
    );
  }
}

/// The card itself: a gradient, the last 4 digits, name and expiry.
class _CardFace extends StatelessWidget {
  final BankCard card;

  const _CardFace({required this.card});

  @override
  Widget build(BuildContext context) {
    return Opacity(
      opacity: card.isFrozen ? 0.55 : 1,
      child: Container(
        height: 190,
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(20),
          gradient: const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFF1E3A8A), Color(0xFF0B1A42)],
          ),
          border: Border.all(color: AppColors.gold.withValues(alpha: 0.6)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Text(
                  'AVENIR',
                  style: TextStyle(
                    color: AppColors.gold,
                    fontWeight: FontWeight.bold,
                    letterSpacing: 3,
                  ),
                ),
                const Spacer(),
                if (card.isFrozen)
                  const Chip(
                    avatar: Icon(Icons.ac_unit, size: 16),
                    label: Text('FROZEN'),
                  )
                else
                  const Text('DEBIT'),
              ],
            ),
            const Spacer(),
            Text(
              '••••  ••••  ••••  ${card.last4}',
              style: const TextStyle(fontSize: 22, letterSpacing: 2),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: Text(
                    card.holderName,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 13),
                  ),
                ),
                Text(card.expiry),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// How much of today's card limit is used.
class _SpendBar extends StatelessWidget {
  final BankCard card;

  const _SpendBar({required this.card});

  @override
  Widget build(BuildContext context) {
    final used = card.dailyLimit == 0
        ? 1.0
        : (card.spentToday / card.dailyLimit).clamp(0.0, 1.0);

    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    'Account ${maskAccountNumber(card.accountNumber)}',
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                Icon(
                  card.onlinePayments ? Icons.language : Icons.wifi_off,
                  size: 16,
                  color: card.onlinePayments ? AppColors.success : Colors.white54,
                ),
                const SizedBox(width: 4),
                Text(
                  card.onlinePayments ? 'Online on' : 'Online off',
                  style: const TextStyle(fontSize: 12),
                ),
              ],
            ),
            const SizedBox(height: 10),
            LinearProgressIndicator(
              value: used,
              minHeight: 8,
              borderRadius: BorderRadius.circular(4),
            ),
            const SizedBox(height: 6),
            Text(
              '${formatMoney(card.spentToday)} of ${formatMoney(card.dailyLimit)} daily limit',
              style: const TextStyle(fontSize: 12),
            ),
          ],
        ),
      ),
    );
  }
}

/// Online payments switch and the daily limit. Owns its text field.
class _SettingsDialog extends StatefulWidget {
  final BankCard card;

  const _SettingsDialog({required this.card});

  @override
  State<_SettingsDialog> createState() => _SettingsDialogState();
}

class _SettingsDialogState extends State<_SettingsDialog> {
  final _formKey = GlobalKey<FormState>();
  late final _limit = TextEditingController(
    text: widget.card.dailyLimit.toStringAsFixed(2),
  );
  late bool _online = widget.card.onlinePayments;

  @override
  void dispose() {
    _limit.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.read<CardViewModel>();

    return AlertDialog(
      title: const Text('Card settings'),
      content: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Online payments'),
              value: _online,
              onChanged: (v) => setState(() => _online = v),
            ),
            TextFormField(
              controller: _limit,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(
                labelText: 'Daily limit',
                prefixText: '€ ',
              ),
              validator: vm.checkLimit,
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
              Navigator.pop(context, (_online, _limit.text.trim()));
            }
          },
          child: const Text('Save'),
        ),
      ],
    );
  }
}

/// A pretend purchase, so freezing and limits can be seen working.
class _PurchaseDialog extends StatefulWidget {
  const _PurchaseDialog();

  @override
  State<_PurchaseDialog> createState() => _PurchaseDialogState();
}

class _PurchaseDialogState extends State<_PurchaseDialog> {
  final _formKey = GlobalKey<FormState>();
  final _merchant = TextEditingController();
  final _amount = TextEditingController();
  bool _online = false;

  @override
  void dispose() {
    _merchant.dispose();
    _amount.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.read<CardViewModel>();

    return AlertDialog(
      title: const Text('Pay with this card'),
      content: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextFormField(
              controller: _merchant,
              textCapitalization: TextCapitalization.words,
              decoration: const InputDecoration(labelText: 'Shop name'),
              validator: (v) =>
                  v == null || v.trim().isEmpty ? 'Enter a shop name' : null,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _amount,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(
                labelText: 'Amount',
                prefixText: '€ ',
              ),
              validator: vm.checkAmount,
            ),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Online purchase'),
              value: _online,
              onChanged: (v) => setState(() => _online = v),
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
              Navigator.pop(context, (
                _merchant.text.trim(),
                _amount.text.trim(),
                _online,
              ));
            }
          },
          child: const Text('Pay'),
        ),
      ],
    );
  }
}
