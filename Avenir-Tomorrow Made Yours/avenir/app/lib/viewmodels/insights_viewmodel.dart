import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/insights.dart';
import '../services/insights_service.dart';

class InsightsViewModel extends ChangeNotifier {
  final InsightsService _service = InsightsService();

  Insights? insights;
  bool isLoading = false;
  String? error;

  Future<void> load() async {
    isLoading = true;
    error = null;
    notifyListeners();

    try {
      insights = await _service.get();
    } on ApiException catch (e) {
      error = e.message;
    }

    isLoading = false;
    notifyListeners();
  }

  void clear() {
    insights = null;
    error = null;
    notifyListeners();
  }
}
