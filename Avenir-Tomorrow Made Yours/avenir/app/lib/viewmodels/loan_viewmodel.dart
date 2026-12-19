import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/loan.dart';
import '../models/loan_type.dart';
import '../services/loan_service.dart';

/// The customer's loans.
class LoanViewModel extends ChangeNotifier {
  final LoanService _service = LoanService();

  List<Loan> loans = [];
  List<LoanType> types = [];
  bool isLoading = false;
  bool isBusy = false;
  String? error;
  bool sessionExpired = false;

  Future<void> load() async {
    isLoading = true;
    error = null;
    sessionExpired = false;
    notifyListeners();

    try {
      final results = await Future.wait([_service.getAll(), _service.getTypes()]);
      loans = results[0] as List<Loan>;
      types = results[1] as List<LoanType>;
    } on ApiException catch (e) {
      error = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isLoading = false;
    notifyListeners();
  }

  /// Each action returns null on success, otherwise the message to show.
  Future<String?> apply(int accountId, String type, double amount, int months) =>
      _run(() => _service.apply(accountId, type, amount, months));

  Future<String?> pay(Loan loan, String password) =>
      _run(() => _service.pay(loan, password));

  Future<String?> _run(Future<void> Function() action) async {
    isBusy = true;
    notifyListeners();

    String? failure;
    try {
      await action();
    } on ApiException catch (e) {
      failure = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isBusy = false;
    notifyListeners();
    if (failure == null) await load();
    return failure;
  }

  void clear() {
    loans = [];
    types = [];
    error = null;
    sessionExpired = false;
    notifyListeners();
  }
}
