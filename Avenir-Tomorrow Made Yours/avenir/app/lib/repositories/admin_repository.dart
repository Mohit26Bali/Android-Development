import '../models/account.dart';
import '../models/bank_transaction.dart';
import '../models/customer.dart';
import '../services/api_service.dart';

/// The data behind the three admin lists.
class AdminRepository {
  final ApiService _api = ApiService();

  Future<List<Customer>> getCustomers() => _api.fetchCustomers();

  Future<List<Account>> getAccounts() => _api.fetchAllAccounts();

  Future<List<BankTransaction>> getTransactions() =>
      _api.fetchAllTransactions();
}
