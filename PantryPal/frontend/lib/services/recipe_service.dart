import '../models/recipe.dart';
import '../models/shopping_item.dart';
import '../repositories/recipe_repository.dart';

enum RecipeFilter { all, ready, rescue }

/// Recipe business logic. The backend ranks recipes (and never counts expired food as available); this layer filters them,
/// picks "Cook tonight", and works out what to add to the shopping list or offer as "used up" after cooking.
class RecipeService {
  final RecipeRepository _repo;
  RecipeService(this._repo);

  Future<List<Recipe>> load() => _repo.getSuggestions();

  List<Recipe> apply(List<Recipe> recipes, RecipeFilter filter) => recipes.where((r) => switch (filter) {
        RecipeFilter.all => true,
        RecipeFilter.ready => r.canCook,
        RecipeFilter.rescue => r.usesExpiring > 0,
      }).toList();

  /// The best recipe for tonight: the backend's first-ranked one.
  Recipe? top(List<Recipe> recipes) => recipes.isEmpty ? null : recipes.first;

  /// True when any recipe both can be cooked now and rescues expiring food (drives the dot on the Cook tab).
  bool hasUrgentWin(List<Recipe> recipes) => recipes.any((r) => r.canCook && r.usesExpiring > 0);

  /// Missing ingredients that are not already on the shopping list.
  List<RecipeIngredient> missingToAdd(Recipe r, List<ShoppingItem> shopping) {
    final onList = shopping.where((s) => !s.purchased).map((s) => s.name.toLowerCase()).toSet();
    return r.ingredients.where((i) => !i.available && !onList.contains(i.name.toLowerCase())).toList();
  }

  bool hasMissing(Recipe r) => r.ingredients.any((i) => !i.available);

  /// Ingredients that exist in the pantry (can be ticked as "used up" after cooking).
  List<RecipeIngredient> usable(Recipe r) => r.ingredients.where((i) => i.available && i.pantryItemId != null).toList();

  /// Pre-ticked: the ones that were about to expire, since those are the ones people finish.
  Set<int> defaultUsedUp(Recipe r) => {for (final i in usable(r)) if (i.expiring) i.pantryItemId!};
}
