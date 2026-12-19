import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/bill_category.dart';
import '../services/bill_service.dart';

/// The bill types, and paying a bill.
class BillViewModel extends ChangeNotifier {
  final BillService _service = BillService();

  List<BillCategory> categories = [];
  bool isLoading = false;
  bool isBusy = false;
  String? error;
  bool sessionExpired = false;

  String? checkReference(String? value, String label) =>
      _service.checkReference(value, label);

  String? checkAmount(String? value, double? balance) =>
      _service.checkAmount(value, balance);

  BillCategory? byKey(String key) {
    for (final c in categories) {
      if (c.key == key) return c;
    }
    return null;
  }

  Future<void> load() async {
    isLoading = true;
    error = null;
    sessionExpired = false;
    notifyListeners();

    try {
      categories = await _service.getCategories();
    } on ApiException catch (e) {
      error = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isLoading = false;
    notifyListeners();
  }

  /// Returns null on success, otherwise the message to show.
  Future<String?> pay({
    required int accountId,
    required BillCategory category,
    required String provider,
    required String reference,
    required String amount,
    required String password,
  }) async {
    isBusy = true;
    sessionExpired = false;
    notifyListeners();

    String? failure;
    try {
      await _service.pay(
        accountId: accountId,
        category: category,
        provider: provider,
        reference: reference,
        amount: amount,
        password: password,
      );
    } on ApiException catch (e) {
      failure = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isBusy = false;
    notifyListeners();
    return failure;
  }

  void clear() {
    categories = [];
    error = null;
    sessionExpired = false;
    notifyListeners();
  }
}
