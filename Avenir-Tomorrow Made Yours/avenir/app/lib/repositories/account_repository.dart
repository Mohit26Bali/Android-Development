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
  Future<Account> openAccount(String accountType, String password) async {
    final body = await _client.post('/accounts', {
      'accountType': accountType,
      'password': password,
    });
    return Account.fromJson(body);
  }

  /// GET /accounts/{id}/transactions, with optional filters
  Future<List<BankTransaction>> getHistory(
    int accountId, {
    String? type,
    DateTime? from,
    DateTime? to,
    String? search,
  }) async {
    final query = <String, String>{
      'type': ?type,
      'from': ?(from == null ? null : _day(from)),
      'to': ?(to == null ? null : _day(to)),
      if (search != null && search.trim().isNotEmpty) 'q': search.trim(),
    };
    final suffix = query.isEmpty ? '' : '?${Uri(queryParameters: query).query}';
    final body =
        await _client.get('/accounts/$accountId/transactions$suffix')
            as List<dynamic>;
    return body.map((json) => BankTransaction.fromJson(json)).toList();
  }

  // 2026-12-18, the way the server reads a date
  String _day(DateTime d) =>
      '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

  /// POST /accounts/{id}/deposit
  Future<void> deposit(int accountId, String amount, String description) =>
      _client.post('/accounts/$accountId/deposit', {
        'amount': amount,
        'description': description,
      });

  /// POST /accounts/{id}/withdraw (needs the password)
  Future<void> withdraw(
    int accountId,
    String amount,
    String description,
    String password,
  ) => _client.post('/accounts/$accountId/withdraw', {
    'amount': amount,
    'description': description,
    'password': password,
  });

  /// POST /transfers
  Future<TransferResult> transfer({
    required int fromAccountId,
    required String toAccountNumber,
    required String amount,
    required String description,
    required String password,
  }) async {
    final body = await _client.post('/transfers', {
      'fromAccountId': fromAccountId,
      'toAccountNumber': toAccountNumber,
      // sent as typed, so no rounding happens on the phone
      'amount': amount,
      'description': description,
      'password': password,
    });
    return TransferResult.fromJson(body);
  }
}
