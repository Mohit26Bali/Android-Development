import 'package:flutter/foundation.dart';

import '../models/account.dart';
import '../models/bank_transaction.dart';
import '../models/customer.dart';
import '../repositories/admin_repository.dart';
import '../services/api_service.dart';

/// Holds the three lists on the admin screen.
class AdminViewModel extends ChangeNotifier {
  final AdminRepository _repository = AdminRepository();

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
        _repository.getCustomers(),
        _repository.getAccounts(),
        _repository.getTransactions(),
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
  String accountNumberOf(int? accountId) {
    for (final a in accounts) {
      if (a.accountId == accountId) return a.accountNumber;
    }
    return '$accountId';
  }

  void clear() {
    customers = [];
    accounts = [];
    transactions = [];
    error = null;
    sessionExpired = false;
    notifyListeners();
  }
}
