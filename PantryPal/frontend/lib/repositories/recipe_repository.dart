import '../data/api_client.dart';
import '../models/recipe.dart';

/// What the rest of the app may ask of the recipe data. The real implementation talks to the API;
/// a test can supply a fake with the same methods.
abstract interface class RecipeRepository {
  Future<List<Recipe>> getSuggestions();
}


/// Recipe endpoints. The backend ranks recipes against the current pantry.
class ApiRecipeRepository implements RecipeRepository {
  final ApiClient _api;
  ApiRecipeRepository(this._api);

  @override
  Future<List<Recipe>> getSuggestions() async => (await _api.get('/recipes/suggestions') as List).map((e) => Recipe.fromJson(e)).toList();
}
