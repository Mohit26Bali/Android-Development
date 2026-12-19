import '../data/api_client.dart';
import '../models/goal.dart';

/// Data access for savings goals.
class GoalRepository {
  final ApiClient _client = ApiClient();

  /// GET /goals
  Future<List<Goal>> getAll() async {
    final body = await _client.get('/goals') as List<dynamic>;
    return body.map((json) => Goal.fromJson(json)).toList();
  }

  /// POST /goals
  Future<void> create(
    String name,
    String category,
    String target,
    String? deadline,
  ) => _client.post('/goals', {
    'name': name,
    'category': category,
    'targetAmount': target,
    'deadline': ?deadline,
  });

  /// POST /goals/{id}/add
  Future<void> add(int goalId, int accountId, String amount) => _client.post(
    '/goals/$goalId/add',
    {'accountId': accountId, 'amount': amount},
  );

  /// POST /goals/{id}/withdraw (needs the password)
  Future<void> withdraw(
    int goalId,
    int accountId,
    String amount,
    String password,
  ) => _client.post('/goals/$goalId/withdraw', {
    'accountId': accountId,
    'amount': amount,
    'password': password,
  });

  /// DELETE /goals/{id}
  Future<void> delete(int goalId) => _client.delete('/goals/$goalId');
}
