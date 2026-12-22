import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import 'household_viewmodel.dart';
import 'tasks_viewmodel.dart';

/// The signed-in shell: loads the tasks and the household TOGETHER and summarises their state for the page
/// (first-load skeleton, full-screen error, offline banner, the overdue badge on the Today tab).
class HomeViewModel extends ChangeNotifier {
  final TasksViewModel _tasks;
  final HouseholdViewModel _household;

  HomeViewModel(this._tasks, this._household) {
    _tasks.addListener(notifyListeners);
    _household.addListener(notifyListeners);
  }

  @override
  void dispose() {
    _tasks.removeListener(notifyListeners);
    _household.removeListener(notifyListeners);
    super.dispose();
  }

  bool get hasData => _tasks.tasks.isNotEmpty || _household.members.isNotEmpty;
  bool get showSkeleton => _tasks.loading && !hasData;
  ApiException? get error => _tasks.error ?? _household.error;
  bool get fullScreenError => error != null && !hasData;
  int get overdueBadge => _tasks.summary?.overdue ?? 0;

  /// [silent] = the quiet background refresh (pull-to-refresh and the 20 s timer).
  Future<void> load({bool silent = false}) => Future.wait([_tasks.load(silent: silent), _household.load()]);
}
