// What an expense was for. The same list as the backend's Category.
enum Category {
  food('FOOD', 'Food'),
  groceries('GROCERIES', 'Groceries'),
  rent('RENT', 'Rent'),
  travel('TRAVEL', 'Travel'),
  bills('BILLS', 'Bills'),
  shopping('SHOPPING', 'Shopping'),
  entertainment('ENTERTAINMENT', 'Entertainment'),
  other('OTHER', 'Other');

  final String apiName; // what the backend calls it
  final String label; // what the user reads

  const Category(this.apiName, this.label);

  static Category fromApi(String? name) => Category.values.firstWhere(
        (category) => category.apiName == name,
        orElse: () => Category.other,
      );
}
