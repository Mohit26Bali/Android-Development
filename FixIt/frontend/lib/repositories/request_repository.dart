import '../data/api_client.dart';
import '../models/history_item.dart';
import '../models/overview.dart';
import '../models/repair_request.dart';

/// What the rest of the app may ask of the request data. The real implementation talks to the API;
/// a test can supply a fake with the same methods.
abstract interface class RequestRepository {
  Future<List<RepairRequest>> getAll();
  Future<Overview> getOverview();
  Future<RepairRequest> create({
    required String title, required String description, required String category, required String location,
    required String priority, DateTime? preferredVisitDate,
  });
  Future<List<HistoryItem>> getHistory(int id);
  Future<RepairRequest> updateStatus(int id, String status, String? note);
}


/// Maintenance-request endpoints. The backend scopes every answer to the caller's role.
class ApiRequestRepository implements RequestRepository {
  final ApiClient _api;
  ApiRequestRepository(this._api);

  @override
  Future<List<RepairRequest>> getAll() async => (await _api.get('/maintenance-requests') as List).map((e) => RepairRequest.fromJson(e)).toList();

  @override
  Future<Overview> getOverview() async => Overview.fromJson(await _api.get('/maintenance-requests/summary'));

  @override
  Future<RepairRequest> create({
    required String title, required String description, required String category, required String location,
    required String priority, DateTime? preferredVisitDate,
  }) async =>
      RepairRequest.fromJson(await _api.post('/maintenance-requests', {
        'title': title, 'description': description, 'category': category, 'location': location, 'priority': priority,
        'preferredVisitDate': preferredVisitDate?.toIso8601String().substring(0, 10),
      }));

  @override
  Future<List<HistoryItem>> getHistory(int id) async => (await _api.get('/maintenance-requests/$id/history') as List).map((e) => HistoryItem.fromJson(e)).toList();

  @override
  Future<RepairRequest> updateStatus(int id, String status, String? note) async =>
      RepairRequest.fromJson(await _api.patch('/maintenance-requests/$id/status', {'status': status, 'note': note}));
}
