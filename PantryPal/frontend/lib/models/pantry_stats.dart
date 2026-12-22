/// Waste statistics from GET /api/pantry/stats ("saved from waste").
class PantryStats {
  final int consumedThisWeek, savedTotal, wastedTotal, savedPercent;
  const PantryStats({required this.consumedThisWeek, required this.savedTotal, required this.wastedTotal, required this.savedPercent});
  factory PantryStats.fromJson(Map<String, dynamic> j) => PantryStats(
      consumedThisWeek: j['consumedThisWeek'], savedTotal: j['savedTotal'], wastedTotal: j['wastedTotal'], savedPercent: j['savedPercent']);
}
