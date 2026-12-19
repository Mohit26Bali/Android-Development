import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/beneficiary.dart';
import '../services/beneficiary_service.dart';

/// The saved payees.
class BeneficiaryViewModel extends ChangeNotifier {
  final BeneficiaryService _service = BeneficiaryService();

  List<Beneficiary> beneficiaries = [];
  bool isLoading = false;
  bool isSaving = false;
  String? error;
  bool sessionExpired = false;

  String? checkAccountNumber(String? value) =>
      _service.checkAccountNumber(value);

  Future<void> load() async {
    isLoading = true;
    error = null;
    sessionExpired = false;
    notifyListeners();

    try {
      beneficiaries = await _service.getAll();
    } on ApiException catch (e) {
      error = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isLoading = false;
    notifyListeners();
  }

  /// Returns null on success, otherwise the message to show.
  Future<String?> add(String accountNumber, String nickname) async {
    isSaving = true;
    notifyListeners();

    String? failure;
    try {
      await _service.add(accountNumber, nickname);
    } on ApiException catch (e) {
      failure = e.message;
    }

    isSaving = false;
    notifyListeners();
    if (failure == null) await load();
    return failure;
  }

  Future<String?> delete(int id) async {
    String? failure;
    try {
      await _service.delete(id);
    } on ApiException catch (e) {
      failure = e.message;
    }
    await load();
    return failure;
  }

  /// On logout, so the next user never sees these payees.
  void clear() {
    beneficiaries = [];
    error = null;
    notifyListeners();
  }
}
