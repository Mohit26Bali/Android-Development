import '../data/api_client.dart';
import '../models/activity.dart';
import '../models/completion.dart';
import '../models/overview.dart';
import '../models/task.dart';

/// What the rest of the app may ask of the task data. The real implementation talks to the API;
/// a test can supply a fake with the same methods.
abstract interface class TaskRepository {
  Future<List<Task>> tasks({int? assigneeId, String? status});
  Future<Overview> summary({int? assigneeId});
  Future<Task> create({
    required String title, String? description, required String category, required int assigneeId, required DateTime dueDate,
    required String priority, required String recurrence, required bool rotate,
  });
  Future<Completion> complete(int id);
  Future<Task> reopen(int id);
  Future<Task> assign(int id, int assigneeId);
  Future<void> delete(int id);
  Future<List<Activity>> activity(int id);
}


/// Task endpoints. Only calls the API and parses JSON into models: the rules (who may do what) live in the backend.
class ApiTaskRepository implements TaskRepository {
  final ApiClient _api;
  ApiTaskRepository(this._api);

  @override
  Future<List<Task>> tasks({int? assigneeId, String? status}) async {
    final qp = <String, String>{'assigneeId': ?assigneeId?.toString(), 'status': ?status};
    final query = qp.isEmpty ? '' : '?${Uri(queryParameters: qp).query}';
    return ((await _api.get('/tasks$query')) as List).map((e) => Task.fromJson(e)).toList();
  }

  @override
  Future<Overview> summary({int? assigneeId}) async => Overview.fromJson(await _api.get('/tasks/summary${assigneeId == null ? '' : '?assigneeId=$assigneeId'}'));

  @override
  Future<Task> create({
    required String title, String? description, required String category, required int assigneeId, required DateTime dueDate,
    required String priority, required String recurrence, required bool rotate,
  }) async =>
      Task.fromJson(await _api.post('/tasks', {
        'title': title, 'description': description, 'category': category, 'assigneeId': assigneeId,
        'dueDate': dueDate.toIso8601String().substring(0, 10), 'priority': priority, 'recurrence': recurrence, 'rotate': rotate,
      }));

  @override
  Future<Completion> complete(int id) async => Completion.fromJson(await _api.patch('/tasks/$id/complete'));
  @override
  Future<Task> reopen(int id) async => Task.fromJson(await _api.patch('/tasks/$id/reopen'));
  @override
  Future<Task> assign(int id, int assigneeId) async => Task.fromJson(await _api.patch('/tasks/$id/assign', {'assigneeId': assigneeId}));
  @override
  Future<void> delete(int id) => _api.delete('/tasks/$id');
  @override
  Future<List<Activity>> activity(int id) async => ((await _api.get('/tasks/$id/activity')) as List).map((e) => Activity.fromJson(e)).toList();
}
