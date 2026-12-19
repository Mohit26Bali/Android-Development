/// A kind of bill and the companies that take it, from GET /api/bills/categories.
class BillCategory {
  final String key; // ELECTRICITY, WATER, MOBILE, INTERNET or TV
  final String label;
  final String referenceLabel; // what to call the number on the bill
  final List<String> providers;

  const BillCategory({
    required this.key,
    required this.label,
    required this.referenceLabel,
    required this.providers,
  });

  factory BillCategory.fromJson(Map<String, dynamic> json) {
    return BillCategory(
      key: json['key'] as String,
      label: json['label'] as String,
      referenceLabel: json['referenceLabel'] as String,
      providers: (json['providers'] as List<dynamic>).cast<String>(),
    );
  }
}
