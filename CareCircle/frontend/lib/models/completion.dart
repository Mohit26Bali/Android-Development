import 'task.dart';

/// What completing a task returns: the updated task, the points earned and (for repeating tasks) the next occurrence.
class Completion {
  final Task task;
  final int pointsAwarded;
  final bool onTime;
  final Task? next;
  const Completion({required this.task, required this.pointsAwarded, required this.onTime, this.next});
  factory Completion.fromJson(Map<String, dynamic> j) => Completion(
      task: Task.fromJson(j['task']), pointsAwarded: j['pointsAwarded'], onTime: j['onTime'], next: j['next'] == null ? null : Task.fromJson(j['next']));
}
