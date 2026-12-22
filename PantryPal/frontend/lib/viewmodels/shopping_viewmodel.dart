import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/pantry_item.dart';
import '../models/shopping_item.dart';
import '../services/shopping_service.dart';
import '../utils/validators.dart';
import 'form_outcome.dart';
import 'pantry_viewmodel.dart';

/// The shopping list. Ticking an item is OPTIMISTIC (instant) and rolled back if the server refuses. Every change also refreshes the
/// pantry view model, because the dashboard's shopping-list count and the Shopping tab badge come from its summary.
class ShoppingViewModel extends ChangeNotifier {
  final ShoppingService _service;
  final PantryViewModel _pantry;
  ShoppingViewModel(this._service, this._pantry);

  List<ShoppingItem> items = [];
  bool loading = false;
  String? error;

  List<ShoppingItem> get toBuy => _service.toBuy(items);
  List<ShoppingItem> get bought => _service.bought(items);

  /// Low-stock pantry items that are not on the list yet ("Running low, tap to add").
  List<PantryItem> get suggestions => _service.restockSuggestions(_pantry.items, items);

  Future<void> load({bool silent = false}) async {
    if (!silent) {
      loading = true;
      notifyListeners();
    }
    try {
      items = await _service.load();
      error = null;
    } on ApiException catch (e) {
      error = e.message;
    }
    loading = false;
    notifyListeners();
  }

  void clear() {
    items = [];
    error = null;
    notifyListeners();
  }

  /// The quick-add row. Field errors come back for 'name' and 'quantity'.
  Future<FormOutcome> addEntry({required String name, required String quantityText, required String unit}) async {
    final errors = _service.checkEntry(name: name, quantityText: quantityText);
    if (errors.isNotEmpty) return FormOutcome(errors: errors);
    return addDirect(name, parseNumber(quantityText)!, unit);
  }

  /// Adds without form checks (restock chips, "add to shopping list" buttons, recipes).
  Future<FormOutcome> addDirect(String name, double quantity, String unit) async {
    try {
      await _service.add(name, quantity, unit);
      await load(silent: true);
      await _pantry.refreshAfterChange();
      return const FormOutcome.success();
    } on ApiException catch (e) {
      return FormOutcome(message: e.message);
    }
  }

  /// True when ticking [item] would complete the shopping trip (so the screen can celebrate).
  bool completesTrip(ShoppingItem item) => _service.completesTrip(items, item);

  /// Ticks or un-ticks an item. Returns null when it worked, otherwise the message to show.
  Future<String?> toggle(ShoppingItem item) async {
    final i = items.indexWhere((x) => x.id == item.id);
    if (i < 0) return null;
    items[i] = item.copyWith(purchased: !item.purchased);
    notifyListeners();
    try {
      await _service.setPurchased(item.id, !item.purchased);
      await load(silent: true);
      await _pantry.refreshAfterChange();
      return null;
    } on ApiException catch (e) {
      items[i] = item; // roll back
      notifyListeners();
      return e.message;
    }
  }

  Future<String?> remove(int id) async {
    items = items.where((s) => s.id != id).toList();
    notifyListeners();
    try {
      await _service.delete(id);
      await load(silent: true);
      await _pantry.refreshAfterChange();
      return null;
    } on ApiException catch (e) {
      await load(silent: true); // show the true list again
      return e.message;
    }
  }
}
