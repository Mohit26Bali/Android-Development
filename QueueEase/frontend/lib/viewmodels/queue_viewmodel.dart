import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/queue_token.dart';
import '../services/queue_service.dart';

/// What happened when the customer tried to take a token.
class TokenOutcome {
  final QueueToken? token;
  final String? message;
  const TokenOutcome({this.token, this.message});
}

/// The customer's walk-in tokens for today. They come with their live position, so reloading them is how "now serving" moves.
class QueueViewModel extends ChangeNotifier {
  final QueueService _service;
  QueueViewModel(this._service);

  List<QueueToken> tokens = [];

  List<QueueToken> get live => _service.live(tokens);

  QueueToken? byId(int id) {
    for (final t in tokens) {
      if (t.id == id) return t;
    }
    return null;
  }

  /// The customer's live token at a given provider, if any.
  QueueToken? liveAt(int venueId) {
    for (final t in live) {
      if (t.providerId == venueId) return t;
    }
    return null;
  }

  Future<void> load({bool silent = true}) async {
    try {
      tokens = await _service.mine();
      notifyListeners();
    } on ApiException {
      // keep the last good tokens; the next poll tries again
    }
  }

  Future<TokenOutcome> take(int venueId) async {
    try {
      final t = await _service.take(venueId);
      await load();
      return TokenOutcome(token: t);
    } on ApiException catch (e) {
      return TokenOutcome(message: e.message);
    }
  }

  Future<String?> cancel(int id) async {
    try {
      await _service.cancel(id);
      await load();
      return null;
    } on ApiException catch (e) {
      return e.message;
    }
  }

  void clear() {
    tokens = [];
    notifyListeners();
  }
}
