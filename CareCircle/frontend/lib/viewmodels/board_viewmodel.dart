import 'package:flutter/foundation.dart';
import '../models/task.dart';
import '../services/task_service.dart';
import 'tasks_viewmodel.dart';

/// The Board tab: search text and the open/done/all switch, applied to the selected member's tasks and grouped by due date.
class BoardViewModel extends ChangeNotifier {
  final TaskService _service;
  final TasksViewModel _tasks;

  BoardViewModel(this._service, this._tasks) {
    _tasks.addListener(notifyListeners);
  }

  @override
  void dispose() {
    _tasks.removeListener(notifyListeners);
    super.dispose();
  }

  int statusIndex = 0; // 0 open, 1 done, 2 all
  String query = '';

  List<(String, List<Task>)> get groups => _service.group(_service.filter(_tasks.scoped, statusIndex: statusIndex, query: query));
  bool get anyShown => groups.isNotEmpty;
  bool get hasTasks => _tasks.scoped.isNotEmpty;

  /// Tab counts: open, done, all.
  int count(int index) => switch (index) {
        0 => _service.countWhere(_tasks.scoped, (t) => !t.done),
        1 => _service.countWhere(_tasks.scoped, (t) => t.done),
        _ => _tasks.scoped.length,
      };

  void setStatus(int i) { statusIndex = i; notifyListeners(); }
  void setQuery(String q) { query = q; notifyListeners(); }
  Future<void> refresh() => _tasks.load(silent: true);
}
