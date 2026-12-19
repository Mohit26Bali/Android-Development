import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/term_deposit.dart';
import '../services/deposit_service.dart';

/// The customer's fixed deposits.
class DepositViewModel extends ChangeNotifier {
  final DepositService _service = DepositService();

  List<TermDeposit> deposits = [];
  List<DepositRate> rates = [];
  bool isLoading = false;
  bool isBusy = false;
  String? error;
  bool sessionExpired = false;

  String? checkAmount(String? value, double? balance) =>
      _service.checkAmount(value, balance);

  Future<void> load() async {
    isLoading = true;
    error = null;
    sessionExpired = false;
    notifyListeners();

    try {
      final results = await Future.wait([_service.getAll(), _service.getRates()]);
      deposits = results[0] as List<TermDeposit>;
      rates = results[1] as List<DepositRate>;
    } on ApiException catch (e) {
      error = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isLoading = false;
    notifyListeners();
  }

  /// Each action returns null on success, otherwise the message to show.
  Future<String?> open(int accountId, String amount, int months, String password) =>
      _run(() => _service.open(accountId, amount, months, password));

  Future<String?> close(TermDeposit deposit) => _run(() => _service.close(deposit));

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
    deposits = [];
    rates = [];
    error = null;
    sessionExpired = false;
    notifyListeners();
  }
}
