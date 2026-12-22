import '../utils/dates.dart';
import '../models/activity.dart';
import '../models/completion.dart';
import '../models/overview.dart';
import '../models/task.dart';
import '../repositories/task_repository.dart';

/// Everything the Today screen needs, worked out from the member's tasks and the backend counts.
class TodayData {
  final List<Task> overdue, today, soon, doneToday;
  final int done, need;
  const TodayData(this.overdue, this.today, this.soon, this.doneToday, this.done, this.need);

  /// Of everything that needed doing today (done + still due + overdue), how much is finished? 1.0 when nothing was needed.
  double get progress => need == 0 ? 1.0 : done / need;
}

/// Task logic: scoping to a member, the Today sections, the Board's filtering and grouping, and the task actions.
/// The permission rules (kids assign only to themselves, who may complete or reopen...) are enforced by the backend.
class TaskService {
  final TaskRepository _repo;
  TaskService(this._repo);

  // ---- reading / acting (thin: the repository does the HTTP) ----
  Future<List<Task>> tasks() => _repo.tasks();
  Future<Overview> summary({int? assigneeId}) => _repo.summary(assigneeId: assigneeId);
  Future<Completion> complete(int id) => _repo.complete(id);
  Future<Task> reopen(int id) => _repo.reopen(id);
  Future<Task> assign(int id, int assigneeId) => _repo.assign(id, assigneeId);
  Future<void> delete(int id) => _repo.delete(id);
  Future<List<Activity>> activity(int id) => _repo.activity(id);

  Future<Task> create({
    required String title, String? description, required String category, required int assigneeId, required DateTime dueDate,
    required String priority, required String recurrence, required bool rotate,
  }) =>
      _repo.create(
        title: title.trim(), description: (description == null || description.trim().isEmpty) ? null : description.trim(), category: category,
        assigneeId: assigneeId, dueDate: dueDate, priority: priority, recurrence: recurrence, rotate: rotate && recurrence != 'NONE');

  // ---- scoping ----
  /// Tasks of one member, or of everyone when [viewingId] is null.
  List<Task> scoped(List<Task> all, int? viewingId) => all.where((t) => viewingId == null || t.assignee.id == viewingId).toList();

  /// How many tasks are still due today or overdue (used to decide when to celebrate).
  int leftToday(List<Task> all, int? viewingId) => scoped(all, viewingId).where((x) => !x.done && x.daysUntilDue <= 0).length;

  // ---- Today ----
  TodayData today(List<Task> scopedTasks, Overview? summary) {
    final overdue = scopedTasks.where((t) => !t.done && t.daysUntilDue < 0).toList();
    final today = scopedTasks.where((t) => !t.done && t.daysUntilDue == 0).toList();
    final soon = scopedTasks.where((t) => !t.done && t.daysUntilDue >= 1 && t.daysUntilDue <= 3).toList();
    final doneToday = scopedTasks.where((t) => t.done && t.completedAt != null && isSameDay(t.completedAt, DateTime.now())).toList();
    final done = summary?.completedToday ?? doneToday.length;
    final need = done + (summary?.dueToday ?? today.length) + (summary?.overdue ?? overdue.length);
    return TodayData(overdue, today, soon, doneToday, done, need);
  }

  // ---- Board ----
  /// [statusIndex]: 0 open, 1 done, 2 all. The search matches title, category and assignee name.
  List<Task> filter(List<Task> scopedTasks, {required int statusIndex, required String query}) => scopedTasks.where((t) {
        if (statusIndex == 0 && t.done) return false;
        if (statusIndex == 1 && !t.done) return false;
        final q = query.trim().toLowerCase();
        return q.isEmpty || t.title.toLowerCase().contains(q) || t.category.toLowerCase().contains(q) || t.assignee.name.toLowerCase().contains(q);
      }).toList();

  static const groupOrder = ['⏰ Overdue', '📅 Today', '🌅 Tomorrow', '🗓️ This week', '🔭 Later', '✅ Done'];

  /// Groups open tasks by due bucket; completed tasks form one "Done" group. Returned in display order, empty groups left out.
  List<(String, List<Task>)> group(List<Task> shown) {
    final groups = <String, List<Task>>{};
    for (final t in shown) {
      final key = t.done ? '✅ Done' : t.daysUntilDue < 0 ? '⏰ Overdue' : t.daysUntilDue == 0 ? '📅 Today' : t.daysUntilDue == 1 ? '🌅 Tomorrow' : t.daysUntilDue <= 7 ? '🗓️ This week' : '🔭 Later';
      groups.putIfAbsent(key, () => []).add(t);
    }
    return [for (final k in groupOrder) if (groups[k] != null) (k, groups[k]!)];
  }

  int countWhere(List<Task> scopedTasks, bool Function(Task) f) => scopedTasks.where(f).length;
}
