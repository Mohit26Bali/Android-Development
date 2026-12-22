import '../services/request_service.dart';
import 'package:flutter/foundation.dart';
import '../models/swipe_moves.dart';
import '../models/repair_request.dart';
import 'requests_viewmodel.dart';

/// One list tab (Jobs, or Urgent when [urgentOnly]): its search text, status chip and priority filter, applied to the shared requests.
/// Each tab gets its own instance, so the two tabs keep independent filters.
class RequestListViewModel extends ChangeNotifier {
  final RequestService _service;
  final RequestsViewModel _requests;
  final bool urgentOnly;

  RequestListViewModel(this._service, this._requests, {this.urgentOnly = false}) {
    _requests.addListener(notifyListeners);
  }

  @override
  void dispose() {
    _requests.removeListener(notifyListeners);
    super.dispose();
  }

  String query = '';
  String? status; // null = all
  String? priority;

  /// Everything this tab can show before the user's filters.
  List<RepairRequest> get base => urgentOnly ? _service.urgent(_requests.requests) : _requests.requests;

  List<RepairRequest> get shown => _service.filter(base, query: query, status: status, priority: priority);

  int count(String? s) => _service.countStatus(base, s);

  bool get hasAnyRequests => _requests.requests.isNotEmpty;

  SwipeMoves swipeMoves(RepairRequest r) => _service.swipeMoves(r);

  void setQuery(String q) { query = q; notifyListeners(); }
  void setStatus(String? s) { status = s; notifyListeners(); }
  void setPriority(String? p) { priority = p; notifyListeners(); }

  Future<void> refresh() => _requests.load(silent: true);
  Future<String?> quickMove(RepairRequest r, String target) => _requests.quickMove(r, target);
}
