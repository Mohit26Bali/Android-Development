import '../models/account.dart';
import '../models/bank_transaction.dart';
import '../models/transfer_result.dart';
import '../services/api_service.dart';

/// Where a customer's banking data comes from. Today it is the REST API;
/// a cache or a test double could be added here without touching the screens.
class AccountRepository {
  final ApiService _api = ApiService();

  Future<List<Account>> getAccounts() => _api.fetchAccounts();

  Future<List<BankTransaction>> getHistory(int accountId) =>
      _api.fetchHistory(accountId);

  Future<TransferResult> transfer({
    required int fromAccountId,
    required String toAccountNumber,
    required String amount,
    required String description,
  }) => _api.transfer(
    fromAccountId: fromAccountId,
    toAccountNumber: toAccountNumber,
    amount: amount,
    description: description,
  );
}
