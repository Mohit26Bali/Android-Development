import '../data/api_client.dart';
import '../models/dashboard_summary.dart';
import '../models/pantry_draft.dart';
import '../models/pantry_item.dart';
import '../models/pantry_stats.dart';

/// What the rest of the app may ask of the pantry data. The real implementation talks to the API;
/// a test can supply a fake with the same methods.
abstract interface class PantryRepository {
  Future<List<PantryItem>> getItems();
  Future<List<PantryItem>> getExpiring(int days);
  Future<DashboardSummary> getSummary();
  Future<PantryStats> getStats();
  Future<PantryItem> create(PantryDraft draft);
  Future<PantryItem> update(int id, PantryDraft draft);
  Future<void> delete(int id);
}


/// Pantry endpoints: items, expiring list, dashboard summary and waste stats.
class ApiPantryRepository implements PantryRepository {
  final ApiClient _api;
  ApiPantryRepository(this._api);

  @override
  Future<List<PantryItem>> getItems() async => _items(await _api.get('/pantry'));

  @override
  Future<List<PantryItem>> getExpiring(int days) async => _items(await _api.get('/pantry/expiring?days=$days'));

  @override
  Future<DashboardSummary> getSummary() async => DashboardSummary.fromJson(await _api.get('/pantry/summary'));

  @override
  Future<PantryStats> getStats() async => PantryStats.fromJson(await _api.get('/pantry/stats'));

  @override
  Future<PantryItem> create(PantryDraft draft) async => PantryItem.fromJson(await _api.post('/pantry', draft.toJson()));

  @override
  Future<PantryItem> update(int id, PantryDraft draft) async => PantryItem.fromJson(await _api.put('/pantry/$id', draft.toJson()));

  /// DELETE means "consumed": the row is removed and the backend logs it for the saved-from-waste stats.
  @override
  Future<void> delete(int id) => _api.delete('/pantry/$id');

  List<PantryItem> _items(dynamic json) => (json as List).map((e) => PantryItem.fromJson(e)).toList();
}
