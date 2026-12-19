import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/support_request.dart';
import '../services/support_service.dart';

/// The customer's messages to the bank.
class SupportViewModel extends ChangeNotifier {
  final SupportService _service = SupportService();

  List<SupportRequest> requests = [];
  bool isLoading = false;
  bool isSending = false;
  String? error;
  bool sessionExpired = false;

  String? checkSubject(String? value) => _service.checkSubject(value);

  String? checkMessage(String? value) => _service.checkMessage(value);

  Future<void> load() async {
    isLoading = true;
    error = null;
    sessionExpired = false;
    notifyListeners();

    try {
      requests = await _service.getAll();
    } on ApiException catch (e) {
      error = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isLoading = false;
    notifyListeners();
  }

  /// Returns null on success, otherwise the message to show.
  Future<String?> send(String category, String subject, String message) async {
    isSending = true;
    notifyListeners();

    String? failure;
    try {
      await _service.send(category, subject, message);
    } on ApiException catch (e) {
      failure = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isSending = false;
    notifyListeners();
    if (failure == null) await load();
    return failure;
  }

  void clear() {
    requests = [];
    error = null;
    sessionExpired = false;
    notifyListeners();
  }
}
