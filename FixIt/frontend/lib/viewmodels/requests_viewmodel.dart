import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/overview.dart';
import '../models/repair_request.dart';
import '../services/request_service.dart';

/// The maintenance requests in the CALLER'S scope (a resident's own, or everything for a technician) plus the dashboard overview.
/// Shared by the dashboard, the Jobs and Urgent tabs, the details page and the status sheet. Every change calls the service and then
/// re-reads from the backend, so the screen always shows what is persisted.
class RequestsViewModel extends ChangeNotifier {
  final RequestService _service;
  RequestsViewModel(this._service);

  List<RepairRequest> requests = [];
  Overview? overview;
  bool loading = true;
  ApiException? error; // non-null => full-screen error with retry when there is nothing cached

  int get urgentBadge => (overview?.urgentOpen ?? 0) + (overview?.slaBreached ?? 0);
  RepairRequest? get nextJob => _service.nextJob(requests);

  RepairRequest? byId(int id) {
    for (final r in requests) {
      if (r.id == id) return r;
    }
    return null;
  }

  /// [silent] refreshes without the full-screen skeleton (pull-to-refresh, the 15 s timer, after changes).
  Future<void> load({bool silent = false}) async {
    if (!silent) {
      loading = true;
      notifyListeners();
    }
    try {
      final s = await _service.loadSnapshot();
      requests = s.requests;
      overview = s.overview;
      error = null;
    } on ApiException catch (e) {
      error = e;
    }
    loading = false;
    notifyListeners();
  }

  /// Wipes everything on sign-out or role change so one role's data never leaks into the other's screens.
  void clear() {
    requests = [];
    overview = null;
    error = null;
    loading = true;
    notifyListeners();
  }

  /// Creates a request. Throws [ApiException] so the wizard can map the backend's field errors onto its steps.
  Future<RepairRequest> create({
    required String title, required String description, required String category, required String location,
    required String priority, DateTime? preferredVisitDate,
  }) async {
    final r = await _service.create(title: title, description: description, category: category, location: location, priority: priority, preferredVisitDate: preferredVisitDate);
    await load(silent: true);
    return r;
  }

  /// Technician action. Throws [ApiException] so the caller can show the backend's reason when a move is refused (400/403/409).
  Future<void> updateStatus(int id, String status, String? note) async {
    await _service.updateStatus(id, status, note);
    await load(silent: true);
  }

  /// Swipe action: returns null when it worked, otherwise the message to show.
  Future<String?> quickMove(RepairRequest r, String status) async {
    try {
      await updateStatus(r.id, status, null);
      return null;
    } on ApiException catch (e) {
      return e.message; // e.g. someone else just changed it (409)
    }
  }
}
