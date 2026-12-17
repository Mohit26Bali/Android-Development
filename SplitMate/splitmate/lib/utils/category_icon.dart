import 'package:material_ui/material_ui.dart';

import '../models/category.dart';

// The icon of a category (Flutter's built-in Material icons)
IconData iconOf(Category category) => switch (category) {
      Category.food => Icons.restaurant,
      Category.groceries => Icons.shopping_cart,
      Category.rent => Icons.home,
      Category.travel => Icons.directions_car,
      Category.bills => Icons.bolt,
      Category.shopping => Icons.shopping_bag,
      Category.entertainment => Icons.movie,
      Category.other => Icons.receipt_long,
    };

// A suggestion for the form, from the words in the description. The person
// can change it: what they choose is what is saved.
Category guessCategory(String description) {
  final text = description.toLowerCase();

  bool has(List<String> words) => words.any(text.contains);

  if (has(['grocer', 'vegetable', 'milk', 'supermarket'])) {
    return Category.groceries;
  }
  if (has(['dinner', 'lunch', 'breakfast', 'food', 'pizza', 'snack', 'meal',
      'restaurant', 'cafe', 'coffee'])) {
    return Category.food;
  }
  if (has(['taxi', 'cab', 'fuel', 'petrol', 'bus', 'train', 'travel', 'flight',
      'trip', 'uber', 'ola', 'toll'])) {
    return Category.travel;
  }
  if (has(['rent', 'hotel', 'room', 'stay'])) return Category.rent;
  if (has(['electric', 'water', 'internet', 'wifi', 'bill', 'gas', 'recharge'])) {
    return Category.bills;
  }
  if (has(['shop', 'clothes', 'amazon', 'gift'])) return Category.shopping;
  if (has(['movie', 'cinema', 'party', 'game', 'concert', 'netflix'])) {
    return Category.entertainment;
  }
  return Category.other;
}
