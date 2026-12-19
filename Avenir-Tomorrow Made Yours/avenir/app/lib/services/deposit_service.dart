import '../models/term_deposit.dart';
import '../repositories/deposit_repository.dart';

/// Fixed deposit rules on the app side. The backend checks them all again.
class DepositService {
  final DepositRepository _repository = DepositRepository();

  Future<List<DepositRate>> getRates() => _repository.getRates();

  Future<List<TermDeposit>> getAll() => _repository.getAll();

  Future<void> open(int accountId, String amount, int months, String password) =>
      _repository.open(accountId, amount.trim(), months, password);

  Future<void> close(TermDeposit deposit) => _repository.close(deposit.depositId);

  /// Null when the amount is acceptable, otherwise the reason.
  String? checkAmount(String? value, double? balance) {
    final text = value?.trim() ?? '';
    final amount = double.tryParse(text);
    if (amount == null || amount < 1000) return 'The smallest deposit is 1000';
    if (!RegExp(r'^\d+(\.\d{1,2})?$').hasMatch(text)) {
      return 'Use at most 2 decimal places';
    }
    if (balance != null && amount > balance) return 'Insufficient balance';
    return null;
  }
}
