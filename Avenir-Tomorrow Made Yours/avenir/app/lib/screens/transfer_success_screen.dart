import 'package:material_ui/material_ui.dart';

import '../models/transfer_result.dart';
import '../theme.dart';
import '../utils/format.dart';

/// The confirmation shown after a successful transfer.
class TransferSuccessScreen extends StatelessWidget {
  final TransferResult result;
  final String toAccountNumber;

  const TransferSuccessScreen({
    super.key,
    required this.result,
    required this.toAccountNumber,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Icon(
                Icons.check_circle,
                size: 96,
                color: Colors.greenAccent,
              ),
              const SizedBox(height: 16),
              Text(
                formatMoney(result.amount),
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontSize: 34,
                  fontWeight: FontWeight.bold,
                  color: AppColors.gold,
                ),
              ),
              const SizedBox(height: 12),
              Text(result.message, textAlign: TextAlign.center),
              const SizedBox(height: 24),
              Text(
                'Transaction ID: ${result.transactionId}\n'
                'To: ${maskAccountNumber(toAccountNumber)}\n'
                'Status: ${result.status}',
                textAlign: TextAlign.center,
                style: const TextStyle(height: 1.8),
              ),
              const SizedBox(height: 32),
              FilledButton(
                onPressed: () =>
                    Navigator.of(context).popUntil((route) => route.isFirst),
                child: const Text('DONE'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
