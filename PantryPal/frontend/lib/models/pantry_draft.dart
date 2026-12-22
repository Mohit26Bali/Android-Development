import 'pantry_item.dart';

/// What the add/edit form sends for create and update (POST/PUT /api/pantry).
class PantryDraft {
  final String name, category, unit;
  final double quantity;
  final double? minimumQuantity;
  final DateTime? expiryDate;

  const PantryDraft({required this.name, required this.category, required this.unit, required this.quantity, this.minimumQuantity, this.expiryDate});

  factory PantryDraft.from(PantryItem i) => PantryDraft(
      name: i.name, category: i.category, unit: i.unit, quantity: i.quantity, minimumQuantity: i.minimumQuantity, expiryDate: i.expiryDate);

  PantryDraft withQuantity(double q) => PantryDraft(name: name, category: category, unit: unit, quantity: q, minimumQuantity: minimumQuantity, expiryDate: expiryDate);

  Map<String, dynamic> toJson() => {
        'name': name.trim(),
        'category': category,
        'quantity': quantity,
        'unit': unit,
        'expiryDate': expiryDate?.toIso8601String().substring(0, 10),
        'minimumQuantity': minimumQuantity,
      };
}
