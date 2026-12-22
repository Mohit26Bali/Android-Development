import 'package:flutter_test/flutter_test.dart';
import 'package:carecircle/models/overview.dart';
import 'package:carecircle/models/task.dart';
import 'package:carecircle/repositories/task_repository.dart';
import 'package:carecircle/services/task_service.dart';
import 'package:carecircle/viewmodels/tasks_viewmodel.dart';

/// A fake repository: no HTTP, no backend. It proves the service and view model depend on the INTERFACE only.
class FakeTaskRepository implements TaskRepository {
  final List<Task> data;
  FakeTaskRepository(this.data);

  @override
  Future<List<Task>> tasks({int? assigneeId, String? status}) async => data;

  @override
  Future<Overview> summary({int? assigneeId}) async => const Overview(dueToday: 1, overdue: 1, open: 2, completed: 0, completedToday: 0);

  @override
  dynamic noSuchMethod(Invocation invocation) => throw UnimplementedError('${invocation.memberName} is not needed in this test');
}

Task task(int id, int assigneeId, int daysFromToday, {String status = 'OPEN'}) {
  final due = DateTime.now().add(Duration(days: daysFromToday));
  return Task.fromJson({
    'id': id, 'title': 'Task $id', 'description': null, 'category': 'Cleaning', 'priority': 'MEDIUM', 'status': status,
    'recurrence': 'NONE', 'rotate': false, 'dueDate': due.toIso8601String().substring(0, 10), 'createdAt': DateTime.now().toIso8601String(),
    'completedAt': null, 'points': 10, 'overdue': daysFromToday < 0 && status == 'OPEN',
    'assignee': {'id': assigneeId, 'name': 'Member $assigneeId', 'roleLabel': 'Mum', 'adult': true, 'avatarEmoji': '🙂', 'color': '#FF8A65'},
    'createdByName': 'Someone', 'completedByName': null, 'nextTaskId': null,
    'canComplete': true, 'canReopen': false, 'canReassign': true, 'canDelete': true,
  });
}

void main() {
  test('view model loads through the service and scopes tasks to the selected member', () async {
    final vm = TasksViewModel(TaskService(FakeTaskRepository([task(1, 1, -1), task(2, 1, 0), task(3, 2, 0)])));
    vm.viewingId = 1;
    await vm.load();
    expect(vm.tasks.length, 3);
    expect(vm.scoped.map((t) => t.id), [1, 2]); // member 2's task is not shown
    expect(vm.leftToday, 2); // one overdue + one due today for member 1
  });

  test('service groups open tasks by due date in display order', () {
    final service = TaskService(FakeTaskRepository([]));
    final groups = service.group([task(1, 1, -2), task(2, 1, 0), task(3, 1, 1), task(4, 1, 20)]);
    expect(groups.map((g) => g.$1), ['⏰ Overdue', '📅 Today', '🌅 Tomorrow', '🔭 Later']);
  });
}
