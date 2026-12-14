import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/account.dart';
import '../models/bank_transaction.dart';
import '../models/customer.dart';
import '../services/admin_service.dart';

/// Holds the three lists on the admin screen.
class AdminViewModel extends ChangeNotifier {
  final AdminService _service = AdminService();

  List<Customer> customers = [];
  List<Account> accounts = [];
  List<BankTransaction> transactions = [];
  bool isLoading = false;
  String? error;
  bool sessionExpired = false;

  /// Loads all three lists at once.
  Future<void> loadAll() async {
    isLoading = true;
    error = null;
    sessionExpired = false;
    notifyListeners();

    try {
      final results = await Future.wait([
        _service.getCustomers(),
        _service.getAccounts(),
        _service.getTransactions(),
      ]);
      customers = results[0] as List<Customer>;
      accounts = results[1] as List<Account>;
      transactions = results[2] as List<BankTransaction>;
    } on ApiException catch (e) {
      error = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isLoading = false;
    notifyListeners();
  }

  /// The number of an account, for showing transactions readably.
  String accountNumberOf(int? accountId) =>
      _service.accountNumberOf(accounts, accountId);

  void clear() {
    customers = [];
    accounts = [];
    transactions = [];
    error = null;
    sessionExpired = false;
    notifyListeners();
  }
}
