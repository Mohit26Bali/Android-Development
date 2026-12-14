import '../data/api_client.dart';
import '../models/account.dart';
import '../models/bank_transaction.dart';
import '../models/transfer_result.dart';
import '../repositories/account_repository.dart';

/// Banking rules on the app side. The backend checks them all again.
class AccountService {
  final AccountRepository _repository = AccountRepository();

  Future<List<Account>> getAccounts() => _repository.getAccounts();

  Future<Account> openAccount(String accountType) =>
      _repository.openAccount(accountType);

  Future<List<BankTransaction>> getHistory(int accountId) =>
      _repository.getHistory(accountId);

  Future<TransferResult> transfer({
    required int fromAccountId,
    required String toAccountNumber,
    required String amount,
    required String description,
  }) async {
    try {
      return await _repository.transfer(
        fromAccountId: fromAccountId,
        toAccountNumber: toAccountNumber,
        amount: amount,
        description: description,
      );
    } on ApiException catch (e) {
      // With no answer we cannot know whether the money moved
      if (e.statusCode != 0) rethrow;
      throw ApiException(
        0,
        '${e.message} Check your balance before trying again.',
      );
    }
  }

  double totalBalance(List<Account> accounts) =>
      accounts.fold(0, (sum, account) => sum + account.balance);

  /// Only these can send money.
  List<Account> activeAccounts(List<Account> accounts) =>
      accounts.where((account) => account.status == 'ACTIVE').toList();

  Account? findById(List<Account> accounts, int? accountId) {
    for (final account in accounts) {
      if (account.accountId == accountId) return account;
    }
    return null;
  }

  /// Null when the destination is acceptable, otherwise the reason.
  String? checkDestination(String? value, Account? source) {
    final number = value?.trim() ?? '';
    if (number.isEmpty) return 'Enter the beneficiary account number';
    if (number == source?.accountNumber) {
      return 'Source and destination must be different';
    }
    return null;
  }

  /// Positive, at most 2 decimals, not more than the balance.
  String? checkAmount(String? value, Account? source) {
    final text = value?.trim() ?? '';
    final amount = double.tryParse(text);
    if (amount == null || amount <= 0) return 'Enter an amount above zero';
    if (!RegExp(r'^\d+(\.\d{1,2})?$').hasMatch(text)) {
      return 'Use at most 2 decimal places';
    }
    if (amount > (source?.balance ?? 0)) return 'Insufficient balance';
    return null;
  }
}
