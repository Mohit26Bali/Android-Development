import '../models/bill_category.dart';
import '../repositories/bill_repository.dart';

/// Bill rules on the app side. The backend checks them all again.
class BillService {
  final BillRepository _repository = BillRepository();

  Future<List<BillCategory>> getCategories() => _repository.getCategories();

  Future<void> pay({
    required int accountId,
    required BillCategory category,
    required String provider,
    required String reference,
    required String amount,
    required String password,
  }) => _repository.pay(
    accountId: accountId,
    category: category.key,
    provider: provider,
    reference: reference.trim(),
    amount: amount.trim(),
    password: password,
  );

  /// Null when the number looks right, otherwise the reason.
  String? checkReference(String? value, String label) {
    if (!RegExp(r'^[A-Za-z0-9-]{4,20}$').hasMatch(value?.trim() ?? '')) {
      return 'Enter the $label (4 to 20 letters or digits)';
    }
    return null;
  }

  /// Null when the amount is acceptable, otherwise the reason.
  String? checkAmount(String? value, double? balance) {
    final text = value?.trim() ?? '';
    final amount = double.tryParse(text);
    if (amount == null || amount <= 0) return 'Enter an amount above zero';
    if (!RegExp(r'^\d+(\.\d{1,2})?$').hasMatch(text)) {
      return 'Use at most 2 decimal places';
    }
    if (amount > 50000) return 'One bill can be at most 50000';
    if (balance != null && amount > balance) return 'Insufficient balance';
    return null;
  }
}
