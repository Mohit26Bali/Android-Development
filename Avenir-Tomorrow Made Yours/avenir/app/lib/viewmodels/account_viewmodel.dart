import 'package:flutter/foundation.dart';

import '../models/account.dart';
import '../models/bank_transaction.dart';
import '../models/transfer_result.dart';
import '../repositories/account_repository.dart';
import '../services/api_service.dart';

/// Holds the accounts shown on the dashboard.
class AccountViewModel extends ChangeNotifier {
  final AccountRepository _repository = AccountRepository();

  List<Account> accounts = [];
  bool isLoading = false;
  String? error;
  bool sessionExpired = false; // the server rejected our token (401)

  List<BankTransaction> history = [];
  bool isHistoryLoading = false;
  String? historyError;

  bool isTransferring = false;
  String? transferError;

  Future<void> loadAccounts() async {
    isLoading = true;
    error = null;
    sessionExpired = false;
    notifyListeners();

    try {
      accounts = await _repository.getAccounts();
    } on ApiException catch (e) {
      error = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isLoading = false;
    notifyListeners();
  }

  /// Loads the transactions of one account.
  Future<void> loadHistory(int accountId) async {
    history = []; // never show another account's lines while loading
    isHistoryLoading = true;
    historyError = null;
    sessionExpired = false;
    notifyListeners();

    try {
      history = await _repository.getHistory(accountId);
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
  }) async {
    isTransferring = true;
    transferError = null;
    notifyListeners();

    TransferResult? result;
    try {
      result = await _repository.transfer(
        fromAccountId: fromAccountId,
        toAccountNumber: toAccountNumber,
        amount: amount,
        description: description,
      );
    } on ApiException catch (e) {
      sessionExpired = e.statusCode == 401;
      // With no answer we cannot know whether the money moved
      transferError = e.statusCode == 0
          ? '${e.message} Check your balance before trying again.'
          : e.message;
    }

    isTransferring = false;
    notifyListeners();

    if (result != null) await loadAccounts();
    return result;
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
