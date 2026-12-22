import '../models/history_item.dart';
import '../models/overview.dart';
import '../models/swipe_moves.dart';
import '../models/repair_request.dart';
import '../repositories/request_repository.dart';
import '../utils/constants.dart';

/// Everything the dashboard, job list and urgent tab load together.
class RequestSnapshot {
  final List<RepairRequest> requests;
  final Overview overview;
  const RequestSnapshot(this.requests, this.overview);
}

/// Request business logic: filtering and ranking for the lists, the technician's "next job", swipe moves, and the report wizard's per-step rules.
/// The status state machine itself lives in the backend: the app only reads each request's allowedNext.
class RequestService {
  final RequestRepository _repo;
  RequestService(this._repo);

  Future<RequestSnapshot> loadSnapshot() async {
    final r = await Future.wait([_repo.getAll(), _repo.getOverview()]);
    return RequestSnapshot(r[0] as List<RepairRequest>, r[1] as Overview);
  }

  Future<RepairRequest> create({
    required String title, required String description, required String category, required String location,
    required String priority, DateTime? preferredVisitDate,
  }) => _repo.create(title: title.trim(), description: description.trim(), category: category, location: location.trim(), priority: priority, preferredVisitDate: preferredVisitDate);

  Future<RepairRequest> updateStatus(int id, String status, String? note) =>
      _repo.updateStatus(id, status, note == null || note.trim().isEmpty ? null : note.trim());

  Future<List<HistoryItem>> getHistory(int id) => _repo.getHistory(id);

  // ---------------------------------------------------------------- lists
  /// The Urgent tab: unresolved and either HIGH priority or past its SLA.
  List<RepairRequest> urgent(List<RepairRequest> all) => all.where((r) => !r.resolved && (r.priority == 'HIGH' || r.slaBreached)).toList();

  /// Search + status + priority filters for the Jobs and Urgent lists.
  List<RepairRequest> filter(List<RepairRequest> base, {String query = '', String? status, String? priority}) {
    final q = query.trim().toLowerCase();
    return base.where((r) {
      if (status != null && r.status != status) return false;
      if (priority != null && r.priority != priority) return false;
      return q.isEmpty || r.title.toLowerCase().contains(q) || r.location.toLowerCase().contains(q) || r.category.toLowerCase().contains(q) || r.code.toLowerCase().contains(q);
    }).toList();
  }

  int countStatus(List<RepairRequest> base, String? status) => status == null ? base.length : base.where((r) => r.status == status).length;

  /// "Needs attention" on the dashboard: SLA-breached first, then the oldest.
  List<RepairRequest> attention(List<RepairRequest> all) {
    final list = urgent(all);
    list.sort((a, b) {
      final byBreach = (b.slaBreached ? 1 : 0).compareTo(a.slaBreached ? 1 : 0);
      return byBreach != 0 ? byBreach : a.createdAt.compareTo(b.createdAt);
    });
    return list;
  }

  /// The most urgent unresolved request (the technician's centre button): SLA breached first, then HIGH priority, then the oldest.
  RepairRequest? nextJob(List<RepairRequest> all) {
    final open = all.where((r) => !r.resolved).toList();
    if (open.isEmpty) return null;
    int rank(RepairRequest r) => (r.slaBreached ? 100 : 0) + (r.priority == 'HIGH' ? 20 : r.priority == 'MEDIUM' ? 10 : 0);
    open.sort((a, b) {
      final c = rank(b).compareTo(rank(a));
      return c != 0 ? c : a.createdAt.compareTo(b.createdAt);
    });
    return open.first;
  }

  /// Swipe targets for a job card, taken from the backend's allowed moves.
  SwipeMoves swipeMoves(RepairRequest r) {
    final next = r.allowedNext;
    return SwipeMoves(next.contains('IN_PROGRESS') ? 'IN_PROGRESS' : null, next.contains('RESOLVED') ? 'RESOLVED' : next.contains('ON_HOLD') ? 'ON_HOLD' : null);
  }

  // ---------------------------------------------------------------- report wizard
  /// The error for a wizard step (0 what, 1 details), or null when it is complete. Steps 2 and 3 always have a valid default.
  String? checkStep(int step, {String? category, required String title, required String description, required String location}) => switch (step) {
        0 => category == null ? 'Pick what is broken' : null,
        1 => title.trim().isEmpty ? 'Give the problem a short title' : description.trim().isEmpty ? 'Describe what is wrong' : location.trim().isEmpty ? 'Tell us which room it is in' : null,
        _ => null,
      };

  /// Which wizard step owns a backend field (so the wizard can jump back to it).
  int stepForField(String field) => field == 'category' ? 0 : (field == 'priority' || field == 'preferredVisitDate') ? 2 : 1;

  static bool validPriority(String p) => priorities.contains(p);
}
