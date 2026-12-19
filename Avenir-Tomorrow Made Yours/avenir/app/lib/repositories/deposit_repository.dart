import '../data/api_client.dart';
import '../models/term_deposit.dart';

/// Data access for fixed deposits.
class DepositRepository {
  final ApiClient _client = ApiClient();

  /// GET /deposits/rates
  Future<List<DepositRate>> getRates() async {
    final body = await _client.get('/deposits/rates') as List<dynamic>;
    return body.map((json) => DepositRate.fromJson(json)).toList();
  }

  /// GET /deposits
  Future<List<TermDeposit>> getAll() async {
    final body = await _client.get('/deposits') as List<dynamic>;
    return body.map((json) => TermDeposit.fromJson(json)).toList();
  }

  /// POST /deposits
  Future<void> open(int accountId, String amount, int months, String password) =>
      _client.post('/deposits', {
        'accountId': accountId,
        'amount': amount,
        'months': months,
        'password': password,
      });

  /// POST /deposits/{id}/close
  Future<void> close(int depositId) =>
      _client.post('/deposits/$depositId/close', {});
}
