import '../models/account.dart';
import '../models/admin_summary.dart';
import '../models/bank_transaction.dart';
import '../models/customer.dart';
import '../repositories/admin_repository.dart';

/// Prepares what the admin screen shows.
class AdminService {
  final AdminRepository _repository = AdminRepository();

  Future<List<Customer>> getCustomers() => _repository.getCustomers();

  Future<List<Account>> getAccounts() => _repository.getAccounts();

  Future<List<BankTransaction>> getTransactions() =>
      _repository.getTransactions();

  Future<AdminSummary> getSummary() => _repository.getSummary();

  Future<void> setBlocked(int accountId, bool blocked) =>
      _repository.setBlocked(accountId, blocked);

  /// True when the text appears in any of the fields (ignoring case).
  bool matches(String query, List<String> fields) {
    final q = query.trim().toLowerCase();
    if (q.isEmpty) return true;
    return fields.any((f) => f.toLowerCase().contains(q));
  }

  /// A transaction holds account ids; show the account numbers instead.
  String accountNumberOf(List<Account> accounts, int? accountId) {
    for (final account in accounts) {
      if (account.accountId == accountId) return account.accountNumber;
    }
    return '$accountId';
  }
}
