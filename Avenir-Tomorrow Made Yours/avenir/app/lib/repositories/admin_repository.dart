import '../data/api_client.dart';
import '../models/account.dart';
import '../models/bank_transaction.dart';
import '../models/customer.dart';

/// Data access for the admin lists.
class AdminRepository {
  final ApiClient _client = ApiClient();

  /// GET /admin/customers
  Future<List<Customer>> getCustomers() async {
    final body = await _client.get('/admin/customers') as List<dynamic>;
    return body.map((json) => Customer.fromJson(json)).toList();
  }

  /// GET /admin/accounts
  Future<List<Account>> getAccounts() async {
    final body = await _client.get('/admin/accounts') as List<dynamic>;
    return body.map((json) => Account.fromJson(json)).toList();
  }

  /// GET /admin/transactions
  Future<List<BankTransaction>> getTransactions() async {
    final body = await _client.get('/admin/transactions') as List<dynamic>;
    return body.map((json) => BankTransaction.fromJson(json)).toList();
  }
}
