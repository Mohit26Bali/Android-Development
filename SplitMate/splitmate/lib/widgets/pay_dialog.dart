import 'package:material_ui/material_ui.dart';

import '../models/debt.dart';
import '../utils/format.dart';

// Asks how much of the debt to pay. It returns the amount, or null if cancelled.
class PayDialog extends StatefulWidget {
  final double owed;
  final List<Debt> payments; // who you pay, from "who pays whom"

  const PayDialog({super.key, required this.owed, this.payments = const []});

  @override
  State<PayDialog> createState() => _PayDialogState();
}

class _PayDialogState extends State<PayDialog> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _amount;

  @override
  void initState() {
    super.initState();
    _amount = TextEditingController(text: widget.owed.toStringAsFixed(2));
  }

  @override
  void dispose() {
    _amount.dispose();
    super.dispose();
  }

  void _set(double value) {
    _amount.text = value.toStringAsFixed(2);
    setState(() {});
  }

  String? _check(String? text) {
    final value = text?.trim() ?? '';
    if (!RegExp(r'^\d{1,8}(\.\d{1,2})?$').hasMatch(value)) {
      return 'Enter an amount such as 100 or 99.50';
    }
    final paise = (double.parse(value) * 100).round();
    if (paise <= 0) return 'Amount must be greater than zero';
    if (paise > (widget.owed * 100).round()) {
      return 'You only owe ${money(widget.owed)}';
    }
    return null;
  }

  void _confirm() {
    if (!_formKey.currentState!.validate()) return;
    Navigator.pop(context, double.parse(_amount.text.trim()));
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('How much do you want to pay?'),
      content: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text('You owe ${money(widget.owed)}. No real money is transferred.'),
            // who the money goes to
            for (final debt in widget.payments)
              Text('${debt.toName}: ${money(debt.amount)}',
                  style: const TextStyle(fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            TextFormField(
              controller: _amount,
              autofocus: true,
              keyboardType:
                  const TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(prefixText: '₹ '),
              validator: _check,
            ),
            const SizedBox(height: 8),
            // quick choices
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                ActionChip(
                    label: const Text('Half'),
                    onPressed: () => _set(widget.owed / 2)),
                ActionChip(
                    label: const Text('Full'),
                    onPressed: () => _set(widget.owed)),
              ],
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        FilledButton(onPressed: _confirm, child: const Text('Confirm')),
      ],
    );
  }
}
