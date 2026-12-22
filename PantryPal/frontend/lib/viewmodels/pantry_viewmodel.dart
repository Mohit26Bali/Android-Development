import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/dashboard_summary.dart';
import '../models/pantry_draft.dart';
import '../models/pantry_item.dart';
import '../models/pantry_stats.dart';
import '../services/pantry_service.dart';

/// The pantry's data, shared by the dashboard, the pantry list, the details page and the forms: items, the dashboard summary,
/// the waste stats and the list's search/filter state. Every change calls the service and then re-reads from the backend,
/// so the screen always shows what is persisted. [version] increases on every successful load so dependent view models can refresh.
class PantryViewModel extends ChangeNotifier {
  final PantryService _service;
  PantryViewModel(this._service);

  List<PantryItem> items = [];
  DashboardSummary? summary;
  PantryStats? stats;
  bool loading = true;
  ApiException? error; // non-null => full-screen error with retry when there is nothing cached
  int version = 0;

  // List filters (UI state shared with the dashboard cards that deep-link into the list)
  String query = '';
  String? category;
  bool lowOnly = false;

  PantryDraft? _lastConsumed; // what "UNDO" re-creates

  // ---- derived data ----
  List<PantryItem> get filtered => _service.filter(items, query: query, category: category, lowOnly: lowOnly);
  List<String> get categories => _service.categoriesOf(items);
  List<PantryItem> get lowStockItems => _service.lowStock(items);

  PantryItem? byId(int id) {
    for (final i in items) {
      if (i.id == id) return i;
    }
    return null;
  }

  // ---- filters ----
  void setQuery(String q) { query = q; notifyListeners(); }
  void setCategory(String? c) { category = c; notifyListeners(); }
  void setLowOnly(bool v) { lowOnly = v; notifyListeners(); }

  // ---- loading ----
  /// [silent] refreshes without the full-screen skeleton (pull-to-refresh, after changes).
  Future<void> load({bool silent = false}) async {
    if (!silent) {
      loading = true;
      notifyListeners();
    }
    try {
      final s = await _service.loadSnapshot();
      items = s.items;
      summary = s.summary;
      stats = s.stats;
      error = null;
      version++;
    } on ApiException catch (e) {
      error = e;
    }
    loading = false;
    notifyListeners();
  }

  Future<void> refreshAfterChange() => load(silent: true);

  /// Wipes everything on sign-out so the next person never sees the previous data.
  void clear() {
    items = [];
    summary = null;
    stats = null;
    error = null;
    loading = true;
    query = '';
    category = null;
    lowOnly = false;
    notifyListeners();
  }

  // ---- actions (each returns null on success, otherwise the message to show) ----

  /// Create (id == null) or update an item. Throws [ApiException] so the form can show field errors.
  Future<void> save(PantryDraft draft, {int? id}) async {
    await _service.save(draft, id: id);
    await refreshAfterChange();
  }

  /// Marks an item consumed (removes it). The data needed to UNDO is remembered.
  Future<String?> consume(PantryItem item) async {
    try {
      await _service.consume(item.id);
      _lastConsumed = PantryDraft.from(item);
      await refreshAfterChange();
      return null;
    } on ApiException catch (e) {
      return e.message;
    }
  }

  /// Re-creates the most recently consumed item.
  Future<String?> undoConsume() async {
    final draft = _lastConsumed;
    if (draft == null) return null;
    try {
      await _service.save(draft);
      _lastConsumed = null;
      await refreshAfterChange();
      return null;
    } on ApiException catch (e) {
      return e.message;
    }
  }

  /// Removes several items at once (used by "I cooked this"). Items already gone are skipped.
  Future<void> consumeMany(Iterable<int> ids) async {
    for (final id in ids) {
      try {
        await _service.consume(id);
      } on ApiException {
        // already removed elsewhere: nothing to do
      }
    }
    await refreshAfterChange();
  }

  /// Quantity stepper: the number changes instantly (optimistic) and is rolled back if the server refuses.
  Future<String?> setQuantity(PantryItem item, double quantity) async {
    final i = items.indexWhere((p) => p.id == item.id);
    if (i < 0) return 'Item not found';
    final old = items[i];
    items[i] = old.withQuantity(quantity);
    notifyListeners();
    try {
      await _service.setQuantity(item, quantity);
      await refreshAfterChange();
      return null;
    } on ApiException catch (e) {
      items[i] = old;
      notifyListeners();
      return e.message;
    }
  }
}
