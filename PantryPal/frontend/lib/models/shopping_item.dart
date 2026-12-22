/// One entry on the shopping list. `purchased` is persisted by the backend.
class ShoppingItem {
  final int id;
  final String name, unit;
  final double quantity;
  final bool purchased;
  const ShoppingItem({required this.id, required this.name, required this.unit, required this.quantity, required this.purchased});

  factory ShoppingItem.fromJson(Map<String, dynamic> j) => ShoppingItem(
      id: j['id'], name: j['name'], unit: j['unit'], quantity: (j['quantity'] as num).toDouble(), purchased: j['purchased']);

  ShoppingItem copyWith({bool? purchased}) => ShoppingItem(id: id, name: name, unit: unit, quantity: quantity, purchased: purchased ?? this.purchased);
}
