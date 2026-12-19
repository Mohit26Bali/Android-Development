import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/account.dart';
import '../models/bank_transaction.dart';
import '../models/transfer_result.dart';
import '../services/account_service.dart';

/// Holds the accounts shown on the dashboard.
class AccountViewModel extends ChangeNotifier {
  final AccountService _service = AccountService();

  List<Account> accounts = [];
  bool isLoading = false;
  String? error;
  bool sessionExpired = false; // the server rejected our token (401)

  List<BankTransaction> history = [];
  bool isHistoryLoading = false;
  String? historyError;

  bool isOpening = false; // a new account is being created
  bool isTransferring = false;
  String? transferError;

  // Calculations and checks live in AccountService; screens ask for them here
  double get totalBalance => _service.totalBalance(accounts);

  List<Account> get activeAccounts => _service.activeAccounts(accounts);

  Account? accountById(int? id) => _service.findById(accounts, id);

  String? checkDestination(String? value, int? fromId) =>
      _service.checkDestination(value, accountById(fromId));

  String? checkAmount(String? value, int? fromId) =>
      _service.checkAmount(value, accountById(fromId));

  Future<void> loadAccounts() async {
    isLoading = true;
    error = null;
    sessionExpired = false;
    notifyListeners();

    try {
      accounts = await _service.getAccounts();
    } on ApiException catch (e) {
      error = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isLoading = false;
    notifyListeners();
  }

  /// Opens a new account, then reloads the list. Returns null on success,
  /// otherwise the message to show.
  Future<String?> openAccount(String accountType, String password) async {
    isOpening = true;
    sessionExpired = false;
    notifyListeners();

    String? failure;
    try {
      await _service.openAccount(accountType, password);
    } on ApiException catch (e) {
      failure = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isOpening = false;
    notifyListeners();

    if (failure == null) await loadAccounts();
    return failure;
  }

  /// Loads the transactions of one account.
  Future<void> loadHistory(
    int accountId, {
    String? type,
    DateTime? from,
    DateTime? to,
    String? search,
  }) async {
    history = []; // never show another account's lines while loading
    isHistoryLoading = true;
    historyError = null;
    sessionExpired = false;
    notifyListeners();

    try {
      history = await _service.getHistory(
        accountId,
        type: type,
        from: from,
        to: to,
        search: search,
      );
    } on ApiException catch (e) {
      historyError = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isHistoryLoading = false;
    notifyListeners();
  }

  /// Sends the transfer, then reloads so the new balances are shown.
  /// Returns null if it failed; [transferError] then says why.
  Future<TransferResult?> transfer({
    required int fromAccountId,
    required String toAccountNumber,
    required String amount,
    required String description,
    required String password,
  }) async {
    isTransferring = true;
    transferError = null;
    notifyListeners();

    TransferResult? result;
    try {
      result = await _service.transfer(
        fromAccountId: fromAccountId,
        toAccountNumber: toAccountNumber,
        amount: amount,
        description: description,
        password: password,
      );
    } on ApiException catch (e) {
      sessionExpired = e.statusCode == 401;
      transferError = e.message;
    }

    isTransferring = false;
    notifyListeners();

    if (result != null) await loadAccounts();
    return result;
  }

  String? checkPositiveAmount(String? value) => _service.checkPositiveAmount(value);

  /// Adds or takes out money, then reloads the balances.
  /// Returns null on success, otherwise the message to show.
  Future<String?> moveCash({
    required bool deposit,
    required int accountId,
    required String amount,
    required String description,
    required String password,
  }) async {
    isTransferring = true;
    sessionExpired = false;
    notifyListeners();

    String? failure;
    try {
      if (deposit) {
        await _service.deposit(accountId, amount, description);
      } else {
        await _service.withdraw(accountId, amount, description, password);
      }
    } on ApiException catch (e) {
      failure = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isTransferring = false;
    notifyListeners();

    if (failure == null) await loadAccounts();
    return failure;
  }

  void clearTransferError() {
    transferError = null;
  }

  /// On logout, so the next user never sees these accounts.
  void clear() {
    accounts = [];
    history = [];
    historyError = null;
    error = null;
    transferError = null;
    sessionExpired = false;
    notifyListeners();
  }
}
