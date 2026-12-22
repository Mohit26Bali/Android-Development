import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/recipe.dart';
import '../services/recipe_service.dart';
import 'pantry_viewmodel.dart';
import 'shopping_viewmodel.dart';

/// The Cook tab. Recipes come ranked from the backend for the CURRENT pantry, so this view model reloads whenever the pantry changes.
class RecipeViewModel extends ChangeNotifier {
  final RecipeService _service;
  final PantryViewModel _pantry;
  final ShoppingViewModel _shopping;
  int _seenVersion = -1;

  RecipeViewModel(this._service, this._pantry, this._shopping) {
    _pantry.addListener(_onPantryChanged);
    _shopping.addListener(notifyListeners); // the sheet's "add missing" button depends on what is already on the list
  }

  @override
  void dispose() {
    _pantry.removeListener(_onPantryChanged);
    _shopping.removeListener(notifyListeners);
    super.dispose();
  }

  List<Recipe> recipes = [];
  RecipeFilter filter = RecipeFilter.all;
  bool loading = false;
  ApiException? error;

  List<Recipe> get filtered => _service.apply(recipes, filter);
  Recipe? get top => _service.top(recipes);
  bool get hasUrgentWin => _service.hasUrgentWin(recipes);

  Recipe? bySlug(String slug) {
    for (final r in recipes) {
      if (r.slug == slug) return r;
    }
    return null;
  }

  /// Missing ingredients still to add (those already on the shopping list are excluded).
  List<RecipeIngredient> missingToAdd(Recipe r) => _service.missingToAdd(r, _shopping.items);
  bool hasMissing(Recipe r) => _service.hasMissing(r);
  List<RecipeIngredient> usable(Recipe r) => _service.usable(r);
  Set<int> defaultUsedUp(Recipe r) => _service.defaultUsedUp(r);

  void _onPantryChanged() {
    if (_pantry.version != _seenVersion) {
      _seenVersion = _pantry.version;
      load(silent: true);
    }
  }

  void setFilter(RecipeFilter f) {
    filter = f;
    notifyListeners();
  }

  Future<void> load({bool silent = false}) async {
    if (!silent) {
      loading = true;
      notifyListeners();
    }
    try {
      recipes = await _service.load();
      error = null;
    } on ApiException catch (e) {
      error = e;
    }
    loading = false;
    notifyListeners();
  }

  void clear() {
    recipes = [];
    _seenVersion = -1;
    notifyListeners();
  }

  /// Adds every missing ingredient not already on the list. Returns (count added, error message).
  Future<(int, String?)> addMissing(Recipe r) async {
    final toAdd = missingToAdd(r);
    for (final i in toAdd) {
      final res = await _shopping.addDirect(i.name, 1, 'pcs');
      if (res.message != null) return (0, res.message);
    }
    return (toAdd.length, null);
  }

  /// "I cooked this": removes the ingredients the user says were used up.
  Future<void> finishCooking(Set<int> usedUpIds) => _pantry.consumeMany(usedUpIds);
}
