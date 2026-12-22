/// One ingredient of a recipe, matched against the pantry by the backend.
class RecipeIngredient {
  final String name;
  final bool available, expiring, expired;
  final int? pantryItemId;
  const RecipeIngredient({required this.name, required this.available, required this.expiring, required this.expired, this.pantryItemId});
  factory RecipeIngredient.fromJson(Map<String, dynamic> j) => RecipeIngredient(
      name: j['name'], available: j['available'], expiring: j['expiring'], expired: j['expired'], pantryItemId: j['pantryItemId']);
}

/// A recipe already ranked against the pantry by the backend (see RecipeService.java).
class Recipe {
  final String slug, title, blurb;
  final int minutes, servings, missingCount, usesExpiring;
  final bool canCook;
  final List<RecipeIngredient> ingredients;
  final List<String> steps;
  const Recipe({required this.slug, required this.title, required this.blurb, required this.minutes, required this.servings,
      required this.missingCount, required this.usesExpiring, required this.canCook, required this.ingredients, required this.steps});
  factory Recipe.fromJson(Map<String, dynamic> j) => Recipe(
        slug: j['slug'], title: j['title'], blurb: j['blurb'], minutes: j['minutes'], servings: j['servings'],
        missingCount: j['missingCount'], usesExpiring: j['usesExpiring'], canCook: j['canCook'],
        ingredients: (j['ingredients'] as List).map((e) => RecipeIngredient.fromJson(e)).toList(),
        steps: (j['steps'] as List).cast<String>(),
      );
}
