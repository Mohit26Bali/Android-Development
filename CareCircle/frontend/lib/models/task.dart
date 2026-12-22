import 'profile.dart';

class Task {
  final int id, points;
  final String title, category, priority, status, recurrence, createdByName;
  final String? description, completedByName;
  final bool rotate, overdue, canComplete, canReopen, canReassign, canDelete;
  final DateTime dueDate, createdAt;
  final DateTime? completedAt;
  final Profile assignee;
  final int? nextTaskId;

  const Task({
    required this.id, required this.title, this.description, required this.category, required this.priority, required this.status,
    required this.recurrence, required this.rotate, required this.dueDate, required this.createdAt, this.completedAt, required this.points,
    required this.overdue, required this.assignee, required this.createdByName, this.completedByName, this.nextTaskId,
    required this.canComplete, required this.canReopen, required this.canReassign, required this.canDelete,
  });

  factory Task.fromJson(Map<String, dynamic> j) => Task(
        id: j['id'], title: j['title'], description: j['description'], category: j['category'], priority: j['priority'], status: j['status'],
        recurrence: j['recurrence'], rotate: j['rotate'], dueDate: DateTime.parse(j['dueDate']), createdAt: DateTime.parse(j['createdAt']),
        completedAt: j['completedAt'] == null ? null : DateTime.parse(j['completedAt']), points: j['points'], overdue: j['overdue'],
        assignee: Profile.fromJson(j['assignee']), createdByName: j['createdByName'], completedByName: j['completedByName'], nextTaskId: j['nextTaskId'],
        canComplete: j['canComplete'], canReopen: j['canReopen'], canReassign: j['canReassign'], canDelete: j['canDelete'],
      );

  bool get done => status == 'COMPLETED';
  bool get repeats => recurrence != 'NONE';

  /// Whole days between today and the due date (negative = in the past).
  int get daysUntilDue {
    final now = DateTime.now();
    return DateTime(dueDate.year, dueDate.month, dueDate.day).difference(DateTime(now.year, now.month, now.day)).inDays;
  }

  bool get dueToday => daysUntilDue == 0;
}
