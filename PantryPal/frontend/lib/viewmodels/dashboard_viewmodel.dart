import 'package:flutter/foundation.dart';
import '../models/dashboard_summary.dart';
import '../models/expiry_status.dart';
import '../models/pantry_stats.dart';
import '../models/recipe.dart';
import 'pantry_viewmodel.dart';
import 'recipe_viewmodel.dart';

/// The Home dashboard: a read-model that combines the pantry view model (summary, stats, item statuses) and the recipe view model
/// ("Cook tonight") into exactly what the screen draws. It holds no data of its own and re-renders when either source changes.
class DashboardViewModel extends ChangeNotifier {
  final PantryViewModel _pantry;
  final RecipeViewModel _recipes;

  DashboardViewModel(this._pantry, this._recipes) {
    _pantry.addListener(notifyListeners);
    _recipes.addListener(notifyListeners);
  }

  @override
  void dispose() {
    _pantry.removeListener(notifyListeners);
    _recipes.removeListener(notifyListeners);
    super.dispose();
  }

  DashboardSummary? get summary => _pantry.summary;
  PantryStats? get stats => _pantry.stats;
  Recipe? get topRecipe => _recipes.top;

  int _count(ExpiryStatus s) => _pantry.items.where((i) => i.status == s).length;

  // Segments of the "pantry health" ring (statuses are computed by the backend).
  int get fresh => _count(ExpiryStatus.fresh);
  int get expiringSoon => _count(ExpiryStatus.expiringSoon);
  int get expired => _count(ExpiryStatus.expired);
  int get noExpiry => _count(ExpiryStatus.noExpiry);

  int get needAttention => (summary?.expired ?? 0) + (summary?.expiringSoon ?? 0);

  String get headline => needAttention == 0 ? 'Your kitchen is in great shape 🎉' : '$needAttention item${needAttention == 1 ? '' : 's'} need attention soon';

  /// Background refresh for pull-to-refresh.
  Future<void> refresh() => _pantry.load(silent: true);
}
