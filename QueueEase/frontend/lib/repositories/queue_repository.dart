import '../data/api_client.dart';
import '../models/queue_status.dart';
import '../models/queue_token.dart';

/// What the rest of the app may ask of the queue data. The real implementation talks to the API;
/// a test can supply a fake with the same methods.
abstract interface class QueueRepository {
  Future<QueueStatus> getStatus(int venueId);
  Future<QueueToken> takeToken(int venueId);
  Future<List<QueueToken>> getMyTokens();
  Future<QueueToken> cancelToken(int id);
}


/// Walk-in queue endpoints.
class ApiQueueRepository implements QueueRepository {
  final ApiClient _api;
  ApiQueueRepository(this._api);

  @override
  Future<QueueStatus> getStatus(int venueId) async => QueueStatus.fromJson(await _api.get('/providers/$venueId/queue'));

  @override
  Future<QueueToken> takeToken(int venueId) async => QueueToken.fromJson(await _api.post('/providers/$venueId/tokens'));

  @override
  Future<List<QueueToken>> getMyTokens() async => (await _api.get('/tokens') as List).map((e) => QueueToken.fromJson(e)).toList();

  @override
  Future<QueueToken> cancelToken(int id) async => QueueToken.fromJson(await _api.patch('/tokens/$id/cancel'));
}
