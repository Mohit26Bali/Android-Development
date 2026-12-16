import 'package:material_ui/material_ui.dart';

// Expenses have no category in the database, so the icon is guessed
// from words in the description
IconData categoryIcon(String description) {
  final text = description.toLowerCase();

  bool has(List<String> words) => words.any(text.contains);

  if (has(['dinner', 'lunch', 'breakfast', 'food', 'pizza', 'snack', 'meal'])) {
    return Icons.restaurant;
  }
  if (has(['grocer', 'vegetable', 'milk'])) return Icons.shopping_cart;
  if (has(['taxi', 'cab', 'fuel', 'petrol', 'bus', 'train', 'travel'])) {
    return Icons.directions_car;
  }
  if (has(['rent', 'hotel', 'room'])) return Icons.home;
  if (has(['electric', 'water', 'internet', 'wifi', 'bill'])) {
    return Icons.bolt;
  }
  return Icons.receipt_long; // anything else
}
