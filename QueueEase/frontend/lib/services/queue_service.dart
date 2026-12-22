import '../models/queue_status.dart';
import '../models/queue_token.dart';
import '../repositories/queue_repository.dart';

/// Walk-in queue business logic. Positions, waits and states are computed by the backend; this layer picks out the live ones.
class QueueService {
  final QueueRepository _repo;
  QueueService(this._repo);

  Future<QueueStatus> status(int venueId) => _repo.getStatus(venueId);
  Future<QueueToken> take(int venueId) => _repo.takeToken(venueId);
  Future<List<QueueToken>> mine() => _repo.getMyTokens();
  Future<QueueToken> cancel(int id) => _repo.cancelToken(id);

  /// Tokens still in play (waiting, or your turn now).
  List<QueueToken> live(List<QueueToken> tokens) => tokens.where((t) => t.live).toList();
}
