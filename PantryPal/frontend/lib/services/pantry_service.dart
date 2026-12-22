import '../data/api_client.dart';
import '../models/dashboard_summary.dart';
import '../models/expiry_status.dart';
import '../models/pantry_draft.dart';
import '../models/pantry_item.dart';
import '../models/pantry_stats.dart';
import '../repositories/pantry_repository.dart';
import '../utils/validators.dart';

/// Everything the dashboard, pantry list and expiring screens load in one go.
class PantrySnapshot {
  final List<PantryItem> items;
  final DashboardSummary summary;
  final PantryStats stats;
  const PantrySnapshot(this.items, this.summary, this.stats);
}

/// The outcome of checking the add/edit form: field errors, or the parsed numbers.
class DraftCheck {
  final Map<String, String> errors;
  final double? quantity;
  final double? minimum;
  const DraftCheck(this.errors, {this.quantity, this.minimum});
  bool get ok => errors.isEmpty;
}

/// What pressing "-" or "+" on the quantity stepper should do.
class QuantityChange {
  final double? newQuantity; // set when the quantity can simply change
  final bool askConsume; // true when going down would reach zero: ask "Used it all?" instead (the backend needs quantity > 0)
  const QuantityChange.to(double q) : newQuantity = q, askConsume = false;
  const QuantityChange.consume() : newQuantity = null, askConsume = true;
}

/// The two groups on the Expiring screen.
class ExpiryGroups {
  final List<PantryItem> expired, soon;
  const ExpiryGroups(this.expired, this.soon);
  bool get isEmpty => expired.isEmpty && soon.isEmpty;
}

/// Pantry business logic: loading, searching and filtering, validating the form, the quantity stepper rules and expiry grouping.
/// The server stays the source of truth for expiry and low-stock; this layer only decides how the app presents and edits them.
class PantryService {
  final PantryRepository _repo;
  PantryService(this._repo);

  /// Loads items, the dashboard summary and the stats in parallel.
  Future<PantrySnapshot> loadSnapshot() async {
    final r = await Future.wait([_repo.getItems(), _repo.getSummary(), _repo.getStats()]);
    return PantrySnapshot(r[0] as List<PantryItem>, r[1] as DashboardSummary, r[2] as PantryStats);
  }

  Future<List<PantryItem>> expiring(int days) => _repo.getExpiring(days);

  /// Search by name plus optional category and low-stock filters.
  List<PantryItem> filter(List<PantryItem> items, {String query = '', String? category, bool lowOnly = false}) {
    final q = query.trim().toLowerCase();
    return items.where((i) {
      if (lowOnly && !i.lowStock) return false;
      if (category != null && i.category != category) return false;
      return q.isEmpty || i.name.toLowerCase().contains(q);
    }).toList();
  }

  List<String> categoriesOf(List<PantryItem> items) => (items.map((e) => e.category).toSet().toList()..sort());

  List<PantryItem> lowStock(List<PantryItem> items) => items.where((i) => i.lowStock).toList();

  /// Same rules as the backend (name required, quantity > 0, minimum a number) so the form can react instantly.
  DraftCheck checkDraft({required String name, required String quantityText, required String minimumText}) {
    final errors = <String, String>{};
    if (name.trim().isEmpty) errors['name'] = 'Name is required';
    final q = parseNumber(quantityText);
    if (q == null || q <= 0) errors['quantity'] = 'Must be greater than zero';
    double? min;
    if (minimumText.trim().isNotEmpty) {
      min = parseNumber(minimumText);
      if (min == null) errors['minimumQuantity'] = 'Enter a number';
    }
    return DraftCheck(errors, quantity: q, minimum: min);
  }

  Future<PantryItem> save(PantryDraft draft, {int? id}) => id == null ? _repo.create(draft) : _repo.update(id, draft);

  /// "Consumed": removes the item (the backend logs it for the saved-from-waste stats).
  Future<void> consume(int id) => _repo.delete(id);

  /// Persists a new quantity for an item.
  Future<PantryItem> setQuantity(PantryItem item, double quantity) => _repo.update(item.id, PantryDraft.from(item).withQuantity(quantity));

  /// Weighable units move in half steps, everything else by one.
  double stepFor(String unit) => const ['kg', 'litre'].contains(unit) ? 0.5 : 1.0;

  /// direction: -1 for "-", +1 for "+". Going to zero (or below) means "used up", which is a consume, not a quantity change.
  QuantityChange adjust(PantryItem item, int direction) {
    final next = item.quantity + direction * stepFor(item.unit);
    return next <= 0 ? const QuantityChange.consume() : QuantityChange.to(next);
  }

  ExpiryGroups groupByExpiry(List<PantryItem> items) => ExpiryGroups(
        items.where((i) => i.status == ExpiryStatus.expired).toList(),
        items.where((i) => i.status != ExpiryStatus.expired).toList(),
      );

  /// A friendlier message for a failed call.
  String describe(ApiException e) => e.message;
}
