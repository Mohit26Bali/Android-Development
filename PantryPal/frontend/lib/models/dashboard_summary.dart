import 'pantry_item.dart';

/// The four dashboard cards plus the "Use soon" list, from GET /api/pantry/summary.
class DashboardSummary {
  final int totalItems, expiringSoon, expired, lowStock, shoppingListCount;
  final List<PantryItem> useSoon;
  const DashboardSummary({required this.totalItems, required this.expiringSoon, required this.expired,
      required this.lowStock, required this.shoppingListCount, required this.useSoon});

  factory DashboardSummary.fromJson(Map<String, dynamic> j) => DashboardSummary(
        totalItems: j['totalItems'], expiringSoon: j['expiringSoon'], expired: j['expired'],
        lowStock: j['lowStock'], shoppingListCount: j['shoppingListCount'],
        useSoon: (j['useSoon'] as List).map((e) => PantryItem.fromJson(e)).toList(),
      );
}
