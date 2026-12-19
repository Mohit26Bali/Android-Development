import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/account.dart';
import '../models/admin_summary.dart';
import '../models/bank_transaction.dart';
import '../models/customer.dart';
import '../services/admin_service.dart';

/// Holds the three lists on the admin screen.
class AdminViewModel extends ChangeNotifier {
  final AdminService _service = AdminService();

  List<Customer> customers = [];
  List<Account> accounts = [];
  List<BankTransaction> transactions = [];
  AdminSummary? summary;
  String query = ''; // the search box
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
        _service.getSummary(),
      ]);
      customers = results[0] as List<Customer>;
      accounts = results[1] as List<Account>;
      transactions = results[2] as List<BankTransaction>;
      summary = results[3] as AdminSummary;
    } on ApiException catch (e) {
      error = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isLoading = false;
    notifyListeners();
  }

  void setQuery(String value) {
    query = value;
    notifyListeners();
  }

  // The lists as the search box narrows them
  List<Customer> get shownCustomers => [
    for (final c in customers)
      if (_service.matches(query, [c.name, c.email])) c,
  ];

  List<Account> get shownAccounts => [
    for (final a in accounts)
      if (_service.matches(query, [
        a.accountHolderName,
        a.accountNumber,
        a.status,
      ]))
        a,
  ];

  /// Blocks or unblocks an account. Returns null on success, else the message.
  Future<String?> setBlocked(Account account, bool blocked) async {
    String? failure;
    try {
      await _service.setBlocked(account.accountId, blocked);
    } on ApiException catch (e) {
      failure = e.message;
      sessionExpired = e.statusCode == 401;
    }
    if (failure == null) await loadAll();
    return failure;
  }

  /// The number of an account, for showing transactions readably.
  String accountNumberOf(int? accountId) =>
      _service.accountNumberOf(accounts, accountId);

  void clear() {
    customers = [];
    accounts = [];
    transactions = [];
    summary = null;
    query = '';
    error = null;
    sessionExpired = false;
    notifyListeners();
  }
}
