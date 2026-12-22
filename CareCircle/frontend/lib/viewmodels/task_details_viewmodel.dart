import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/activity.dart';
import '../models/task.dart';
import '../services/task_service.dart';
import 'tasks_viewmodel.dart';

/// One task's details page: the task itself (read LIVE from the tasks view model), its activity timeline (reloaded whenever the
/// task changes) and the actions. Buttons follow the SERVER'S permissions on the task (canComplete, canReopen...), never guesses.
class TaskDetailsViewModel extends ChangeNotifier {
  final TaskService _service;
  final TasksViewModel _tasks;
  final int taskId;
  String? _seenKey;
  bool _disposed = false;

  TaskDetailsViewModel(this._service, this._tasks, this.taskId) {
    _seenKey = _keyOf(task);
    _tasks.addListener(_onTasksChanged);
    loadActivity();
  }

  @override
  void dispose() {
    _disposed = true;
    _tasks.removeListener(_onTasksChanged);
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }

  List<Activity> activity = [];
  bool loadingActivity = true;
  String? activityError;
  bool busy = false;

  Task? get task {
    for (final t in _tasks.tasks) {
      if (t.id == taskId) return t;
    }
    return null;
  }

  String? _keyOf(Task? t) => t == null ? null : '${t.status}-${t.assignee.id}-${t.nextTaskId}-${t.completedAt}';

  // Reload the timeline whenever something about the task changed.
  void _onTasksChanged() {
    final key = _keyOf(task);
    if (key != null && key != _seenKey) {
      _seenKey = key;
      loadActivity(silent: true);
    }
    notifyListeners();
  }

  Future<void> loadActivity({bool silent = false}) async {
    if (!silent) {
      loadingActivity = true;
      notifyListeners();
    }
    try {
      activity = await _service.activity(taskId);
      activityError = null;
    } on ApiException catch (e) {
      activityError = e.message;
    }
    loadingActivity = false;
    notifyListeners();
  }

  Future<CompleteResult> complete(Task t) async {
    busy = true;
    notifyListeners();
    final r = await _tasks.complete(t);
    busy = false;
    notifyListeners();
    return r;
  }

  /// Reopen / reassign. Return null on success, otherwise the message to show.
  Future<String?> reopen(Task t) => _run(() => _tasks.reopen(t));
  Future<String?> assign(Task t, int memberId) => _run(() => _tasks.assign(t, memberId));
  Future<String?> delete(Task t) => _tasks.delete(t);

  Future<String?> _run(Future<String?> Function() action) async {
    busy = true;
    notifyListeners();
    final error = await action();
    busy = false;
    notifyListeners();
    return error;
  }
}
