import 'package:flutter/foundation.dart';
import '../models/expiry_status.dart';
import '../models/pantry_item.dart';
import '../services/pantry_service.dart';
import 'pantry_viewmodel.dart';
import 'shopping_viewmodel.dart';

/// What happened when the stepper was pressed.
enum StepResult { changed, askConsume, failed }

/// The item details page. The item is read LIVE from the pantry view model (so edits and steps show instantly).
/// The stepper rule lives in the service: reaching zero means "used up", so the screen is told to ask instead of sending 0.
class ItemDetailsViewModel extends ChangeNotifier {
  final PantryService _service;
  final PantryViewModel _pantry;
  final ShoppingViewModel _shopping;
  final int itemId;

  ItemDetailsViewModel(this._service, this._pantry, this._shopping, this.itemId) {
    _pantry.addListener(notifyListeners); // re-render when the pantry changes
  }

  @override
  void dispose() {
    _pantry.removeListener(notifyListeners);
    super.dispose();
  }

  /// null once the item has been consumed/deleted: the screen closes itself.
  PantryItem? get item => _pantry.byId(itemId);

  /// Consuming an in-date item counts as "saved" and earns a celebration.
  bool get consumedInDate => item != null && item!.status != ExpiryStatus.expired;

  String? lastError;

  Future<StepResult> step(int direction) async {
    final current = item;
    if (current == null) return StepResult.failed;
    final change = _service.adjust(current, direction);
    if (change.askConsume) return StepResult.askConsume;
    lastError = await _pantry.setQuantity(current, change.newQuantity!);
    return lastError == null ? StepResult.changed : StepResult.failed;
  }

  Future<String?> consume() async {
    final current = item;
    return current == null ? null : _pantry.consume(current);
  }

  Future<String?> addToShoppingList() async {
    final current = item;
    if (current == null) return null;
    final r = await _shopping.addDirect(current.name, 1, current.unit);
    return r.message;
  }
}
