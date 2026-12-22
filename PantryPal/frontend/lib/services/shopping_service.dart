import '../models/pantry_item.dart';
import '../models/shopping_item.dart';
import '../repositories/shopping_repository.dart';
import '../utils/validators.dart';

/// Shopping-list business logic: validating a new entry, splitting the list into "to buy" and "in the basket",
/// spotting the moment a shopping trip is completed, and suggesting restocks from low-stock pantry items.
class ShoppingService {
  final ShoppingRepository _repo;
  ShoppingService(this._repo);

  Future<List<ShoppingItem>> load() => _repo.getItems();

  /// Field errors for a quick-add entry (empty map = valid). Same rules as the backend.
  Map<String, String> checkEntry({required String name, required String quantityText}) {
    final errors = <String, String>{};
    if (name.trim().isEmpty) errors['name'] = 'Enter an item';
    final q = parseNumber(quantityText);
    if (q == null || q <= 0) errors['quantity'] = '> 0';
    return errors;
  }

  Future<void> add(String name, double quantity, String unit) => _repo.add(name.trim(), quantity, unit);

  Future<void> setPurchased(int id, bool purchased) => _repo.setPurchased(id, purchased);

  Future<void> delete(int id) => _repo.delete(id);

  List<ShoppingItem> toBuy(List<ShoppingItem> items) => items.where((s) => !s.purchased).toList();

  List<ShoppingItem> bought(List<ShoppingItem> items) => items.where((s) => s.purchased).toList();

  /// Ticking the LAST unbought item completes the trip (the screen celebrates).
  bool completesTrip(List<ShoppingItem> items, ShoppingItem tapped) => !tapped.purchased && toBuy(items).length == 1;

  /// Low-stock pantry items that are not already waiting on the list.
  List<PantryItem> restockSuggestions(List<PantryItem> pantry, List<ShoppingItem> items) {
    final onList = toBuy(items).map((s) => s.name.toLowerCase()).toSet();
    return pantry.where((p) => p.lowStock && !onList.contains(p.name.toLowerCase())).toList();
  }
}
