import '../models/beneficiary.dart';
import '../repositories/beneficiary_repository.dart';

/// Payee rules on the app side. The backend checks them all again.
class BeneficiaryService {
  final BeneficiaryRepository _repository = BeneficiaryRepository();

  Future<List<Beneficiary>> getAll() => _repository.getAll();

  Future<Beneficiary> add(String accountNumber, String nickname) =>
      _repository.add(accountNumber.trim(), nickname.trim());

  Future<void> delete(int id) => _repository.delete(id);

  /// Null when the number looks right, otherwise the reason.
  String? checkAccountNumber(String? value) {
    final text = value?.trim() ?? '';
    if (!RegExp(r'^[0-9]{10}$').hasMatch(text)) {
      return 'An account number has 10 digits';
    }
    return null;
  }
}
