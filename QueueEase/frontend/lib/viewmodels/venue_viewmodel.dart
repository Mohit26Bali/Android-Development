import '../services/venue_service.dart';
import 'dart:async';
import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/slots_of_day.dart';
import '../models/queue_status.dart';
import '../models/queue_token.dart';
import '../models/slot.dart';
import '../models/venue.dart';
import '../services/queue_service.dart';
import 'explore_viewmodel.dart';
import 'queue_viewmodel.dart';

/// The provider page for one venue: the date strip, that day's slots, the selected slot, and the walk-in counter.
/// It owns a 6-second timer that keeps "now serving" moving while the page is open (cancelled on dispose).
class VenueViewModel extends ChangeNotifier {
  final VenueService _service;
  final QueueService _queueService;
  final ExploreViewModel _explore;
  final QueueViewModel _tokens;
  final int venueId;

  VenueViewModel(this._service, this._queueService, this._explore, this._tokens, this.venueId) {
    _explore.addListener(notifyListeners); // the venue's own card data (fees, next slot) may refresh
    _tokens.addListener(notifyListeners); // my live token at this venue may change
    loadDay();
    pollQueue();
    _poll = Timer.periodic(const Duration(seconds: 6), (_) => pollQueue());
  }

  Timer? _poll;
  bool _disposed = false;

  @override
  void dispose() {
    _disposed = true;
    _poll?.cancel();
    _explore.removeListener(notifyListeners);
    _tokens.removeListener(notifyListeners);
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }

  // ---- state ----
  int dayIndex = 0;
  int mode = 0; // 0 = book a slot, 1 = walk-in queue
  Slot? selected;
  SlotsOfDay? day; // null while loading
  ApiException? dayError;
  QueueStatus? queue;

  int get daysAhead => VenueService.daysAhead;
  DateTime get date => _service.dayAt(dayIndex);
  DateTime dateAt(int index) => _service.dayAt(index);
  Venue? get venue => _explore.byId(venueId);
  QueueToken? get myToken => _tokens.liveAt(venueId);
  bool get canGoNextDay => dayIndex < daysAhead - 1;

  // ---- actions ----
  void setMode(int m) { mode = m; notifyListeners(); }

  void selectSlot(Slot? s) { selected = s; notifyListeners(); }

  /// Taps a slot: selects it, or un-selects it if it was already selected.
  void toggleSlot(Slot s) { selected = selected?.id == s.id ? null : s; notifyListeners(); }

  Future<void> selectDay(int index) async {
    dayIndex = index;
    await loadDay();
  }

  Future<void> nextDay() => selectDay(dayIndex + 1);

  Future<void> loadDay() async {
    selected = null;
    day = null;
    dayError = null;
    notifyListeners();
    try {
      day = await _service.loadDay(venueId, date);
    } on ApiException catch (e) {
      dayError = e;
    }
    notifyListeners();
  }

  Future<void> pollQueue() async {
    try {
      queue = await _queueService.status(venueId);
      notifyListeners();
    } on ApiException {
      // transient: keep the last value
    }
  }

  /// Takes a walk-in token; the outcome carries the token (to open it) or the message to show.
  Future<TokenOutcome> takeToken() async {
    final outcome = await _tokens.take(venueId);
    if (outcome.token == null) await pollQueue(); // e.g. "you already hold a token": refresh the counter
    return outcome;
  }
}
