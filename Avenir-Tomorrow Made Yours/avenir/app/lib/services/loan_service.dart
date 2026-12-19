import '../models/loan.dart';
import '../models/loan_type.dart';
import '../repositories/loan_repository.dart';

/// Loan rules on the app side. The backend checks them all again.
class LoanService {
  final LoanRepository _repository = LoanRepository();

  Future<List<Loan>> getAll() => _repository.getAll();

  Future<List<LoanType>> getTypes() => _repository.getTypes();

  Future<void> apply(int accountId, String type, double amount, int months) =>
      _repository.apply(accountId, type, amount.toStringAsFixed(2), months);

  Future<void> pay(Loan loan, String password) =>
      _repository.pay(loan.loanId, password);
}
