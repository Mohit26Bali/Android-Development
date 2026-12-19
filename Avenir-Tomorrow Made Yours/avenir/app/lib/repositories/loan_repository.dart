import '../data/api_client.dart';
import '../models/loan.dart';
import '../models/loan_type.dart';

/// Data access for loans.
class LoanRepository {
  final ApiClient _client = ApiClient();

  /// GET /loans
  Future<List<Loan>> getAll() async {
    final body = await _client.get('/loans') as List<dynamic>;
    return body.map((json) => Loan.fromJson(json)).toList();
  }

  /// GET /loans/types
  Future<List<LoanType>> getTypes() async {
    final body = await _client.get('/loans/types') as List<dynamic>;
    return body.map((json) => LoanType.fromJson(json)).toList();
  }

  /// POST /loans
  Future<void> apply(int accountId, String type, String amount, int months) =>
      _client.post('/loans', {
        'accountId': accountId,
        'type': type,
        'amount': amount,
        'months': months,
      });

  /// POST /loans/{id}/pay
  Future<void> pay(int loanId, String password) =>
      _client.post('/loans/$loanId/pay', {'password': password});
}
