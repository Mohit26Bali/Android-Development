import '../data/api_client.dart';
import '../models/account.dart';
import '../models/bank_transaction.dart';
import '../models/transfer_result.dart';

/// Data access for a customer: calls the endpoints and turns JSON into models.
class AccountRepository {
  final ApiClient _client = ApiClient();

  /// GET /accounts
  Future<List<Account>> getAccounts() async {
    final body = await _client.get('/accounts') as List<dynamic>;
    return body.map((json) => Account.fromJson(json)).toList();
  }

  /// POST /accounts: opens a new SAVINGS or CURRENT account
  Future<Account> openAccount(String accountType) async {
    final body = await _client.post('/accounts', {'accountType': accountType});
    return Account.fromJson(body);
  }

  /// GET /accounts/{id}/transactions
  Future<List<BankTransaction>> getHistory(int accountId) async {
    final body =
        await _client.get('/accounts/$accountId/transactions') as List<dynamic>;
    return body.map((json) => BankTransaction.fromJson(json)).toList();
  }

  /// POST /transfers
  Future<TransferResult> transfer({
    required int fromAccountId,
    required String toAccountNumber,
    required String amount,
    required String description,
  }) async {
    final body = await _client.post('/transfers', {
      'fromAccountId': fromAccountId,
      'toAccountNumber': toAccountNumber,
      // sent as typed, so no rounding happens on the phone
      'amount': amount,
      'description': description,
    });
    return TransferResult.fromJson(body);
  }
}
