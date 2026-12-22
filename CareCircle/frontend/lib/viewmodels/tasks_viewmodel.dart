import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/completion.dart';
import '../models/overview.dart';
import '../models/task.dart';
import '../services/task_service.dart';

/// What happened when a task's check was tapped: the completion (points, next occurrence) or an error message.
class CompleteResult {
  final Completion? completion;
  final String? error;
  const CompleteResult({this.completion, this.error});
}

/// The household's tasks and the dashboard counts. [viewingId] is the member selector: whose tasks the Today and Board screens show
/// (it starts as the signed-in member; null = everyone). Every change calls the service and then re-reads from the backend,
/// so the screen always shows what is persisted.
class TasksViewModel extends ChangeNotifier {
  final TaskService _service;
  TasksViewModel(this._service);

  List<Task> tasks = [];
  Overview? summary; // counts for [viewingId]
  int? viewingId;
  bool loading = true;
  ApiException? error; // non-null => full-screen error with retry when there is nothing cached

  List<Task> get scoped => _service.scoped(tasks, viewingId);
  int get openCount => tasks.where((t) => !t.done).length;
  int get leftToday => _service.leftToday(tasks, viewingId);

  /// Called after sign-in: by default you look at your own tasks.
  void startFor(int memberId) {
    viewingId = memberId;
    load();
  }

  /// [silent] refreshes without the full-screen skeleton (pull-to-refresh, the 20 s timer, after changes).
  Future<void> load({bool silent = false}) async {
    if (!silent) {
      loading = true;
      notifyListeners();
    }
    try {
      final r = await Future.wait([_service.tasks(), _service.summary(assigneeId: viewingId)]);
      tasks = r[0] as List<Task>;
      summary = r[1] as Overview;
      error = null;
    } on ApiException catch (e) {
      error = e;
    }
    loading = false;
    notifyListeners();
  }

  /// Switch whose tasks are shown ("everyone" = null).
  Future<void> view(int? memberId) async {
    viewingId = memberId;
    notifyListeners();
    try {
      summary = await _service.summary(assigneeId: memberId);
      notifyListeners();
    } on ApiException {
      // keep the previous counts
    }
  }

  void clear() {
    tasks = [];
    summary = null;
    viewingId = null;
    error = null;
    loading = true;
    notifyListeners();
  }

  /// Creates a task. Throws [ApiException] so the form can show the backend's field errors.
  Future<Task> create({
    required String title, String? description, required String category, required int assigneeId, required DateTime dueDate,
    required String priority, required String recurrence, required bool rotate,
  }) async {
    final t = await _service.create(title: title, description: description, category: category, assigneeId: assigneeId, dueDate: dueDate, priority: priority, recurrence: recurrence, rotate: rotate);
    await load(silent: true);
    return t;
  }

  Future<CompleteResult> complete(Task t) async {
    try {
      final c = await _service.complete(t.id);
      await load(silent: true);
      return CompleteResult(completion: c);
    } on ApiException catch (e) {
      return CompleteResult(error: e.message);
    }
  }

  /// Each action returns null on success, otherwise the message to show.
  Future<String?> reopen(Task t) => _act(() => _service.reopen(t.id));
  Future<String?> assign(Task t, int assigneeId) => _act(() => _service.assign(t.id, assigneeId));
  Future<String?> delete(Task t) => _act(() => _service.delete(t.id));

  Future<String?> _act(Future<void> Function() action) async {
    try {
      await action();
      await load(silent: true);
      return null;
    } on ApiException catch (e) {
      return e.message;
    }
  }
}
