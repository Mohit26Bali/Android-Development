import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/goal.dart';
import '../services/goal_service.dart';

/// The customer's savings goals.
class GoalViewModel extends ChangeNotifier {
  final GoalService _service = GoalService();

  List<Goal> goals = [];
  bool isLoading = false;
  bool isBusy = false;
  String? error;
  bool sessionExpired = false;

  String? checkAmount(String? value, {double? most}) =>
      _service.checkAmount(value, most: most);

  Future<void> load() async {
    isLoading = true;
    error = null;
    sessionExpired = false;
    notifyListeners();

    try {
      goals = await _service.getAll();
    } on ApiException catch (e) {
      error = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isLoading = false;
    notifyListeners();
  }

  /// Each action returns null on success, otherwise the message to show.
  Future<String?> create(String name, String category, String target, DateTime? deadline) =>
      _run(() => _service.create(name, category, target, deadline));

  Future<String?> add(Goal goal, int accountId, String amount) =>
      _run(() => _service.add(goal, accountId, amount));

  Future<String?> withdraw(Goal goal, int accountId, String amount, String password) =>
      _run(() => _service.withdraw(goal, accountId, amount, password));

  Future<String?> delete(Goal goal) => _run(() => _service.delete(goal));

  Future<String?> _run(Future<void> Function() action) async {
    isBusy = true;
    sessionExpired = false;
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
    goals = [];
    error = null;
    sessionExpired = false;
    notifyListeners();
  }
}
