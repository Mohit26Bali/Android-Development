import 'expiry_status.dart';

/// One product in the kitchen, as returned by the API. Expiry status, days left, freshness and low-stock are
/// all computed by the backend; this class only reads them.
class PantryItem {
  final int id;
  final String name, category, unit;
  final double quantity;
  final double? minimumQuantity;
  final DateTime? expiryDate;
  final int? daysUntilExpiry;
  final ExpiryStatus status;
  final bool lowStock;
  final int? freshnessPercent; // 0-100 share of shelf life left (null = no expiry)

  PantryItem({
    required this.id, required this.name, required this.category, required this.unit,
    required this.quantity, this.minimumQuantity, this.expiryDate, this.daysUntilExpiry,
    required this.status, required this.lowStock, this.freshnessPercent,
  });

  factory PantryItem.fromJson(Map<String, dynamic> j) => PantryItem(
        id: j['id'],
        name: j['name'],
        category: j['category'] ?? 'Other',
        unit: j['unit'],
        quantity: (j['quantity'] as num).toDouble(),
        minimumQuantity: (j['minimumQuantity'] as num?)?.toDouble(),
        expiryDate: j['expiryDate'] == null ? null : DateTime.parse(j['expiryDate']),
        daysUntilExpiry: j['daysUntilExpiry'],
        status: ExpiryStatus.fromApi(j['expiryStatus']),
        lowStock: j['lowStock'] ?? false,
        freshnessPercent: j['freshnessPercent'],
      );

  /// A copy with a different quantity (used for the instant "optimistic" update; the server value replaces it on reload).
  PantryItem withQuantity(double q) => PantryItem(
        id: id, name: name, category: category, unit: unit, quantity: q, minimumQuantity: minimumQuantity,
        expiryDate: expiryDate, daysUntilExpiry: daysUntilExpiry, status: status, freshnessPercent: freshnessPercent,
        lowStock: minimumQuantity != null && q <= minimumQuantity!,
      );
}
