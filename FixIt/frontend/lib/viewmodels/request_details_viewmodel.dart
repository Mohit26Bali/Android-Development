import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/history_item.dart';
import '../models/repair_request.dart';
import '../services/request_service.dart';
import 'requests_viewmodel.dart';

/// One request's details page: the request itself (read LIVE from the requests view model) and its status history, which reloads
/// whenever the request changes (its updatedAt moves on every status change).
class RequestDetailsViewModel extends ChangeNotifier {
  final RequestService _service;
  final RequestsViewModel _requests;
  final int requestId;
  DateTime? _seenUpdate;
  bool _disposed = false;

  RequestDetailsViewModel(this._service, this._requests, this.requestId) {
    _seenUpdate = request?.updatedAt;
    _requests.addListener(_onRequestsChanged);
    loadHistory();
  }

  @override
  void dispose() {
    _disposed = true;
    _requests.removeListener(_onRequestsChanged);
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }

  List<HistoryItem> history = [];
  bool loadingHistory = true;
  String? historyError;

  RepairRequest? get request => _requests.byId(requestId);

  void _onRequestsChanged() {
    final r = request;
    if (r != null && r.updatedAt != _seenUpdate) {
      _seenUpdate = r.updatedAt;
      loadHistory(silent: true);
    }
    notifyListeners();
  }

  Future<void> loadHistory({bool silent = false}) async {
    if (!silent) {
      loadingHistory = true;
      notifyListeners();
    }
    try {
      history = await _service.getHistory(requestId);
      historyError = null;
    } on ApiException catch (e) {
      historyError = e.message;
    }
    loadingHistory = false;
    notifyListeners();
  }
}
