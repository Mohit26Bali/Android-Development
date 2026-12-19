/// The charts' data, as returned by GET /api/insights.
class Insights {
  final List<MonthTotal> months;
  final double thisMonthIn;
  final double thisMonthOut;
  final List<Slice> outBreakdown;
  final List<Slice> topRecipients;

  const Insights({
    required this.months,
    required this.thisMonthIn,
    required this.thisMonthOut,
    required this.outBreakdown,
    required this.topRecipients,
  });

  /// True when there is nothing to draw yet.
  bool get isEmpty =>
      months.every((m) => m.moneyIn == 0 && m.moneyOut == 0);

  factory Insights.fromJson(Map<String, dynamic> json) {
    List<T> list<T>(String key, T Function(Map<String, dynamic>) make) =>
        (json[key] as List<dynamic>)
            .map((e) => make(e as Map<String, dynamic>))
            .toList();

    return Insights(
      months: list('months', MonthTotal.fromJson),
      thisMonthIn: (json['thisMonthIn'] as num).toDouble(),
      thisMonthOut: (json['thisMonthOut'] as num).toDouble(),
      outBreakdown: list('outBreakdown', Slice.fromJson),
      topRecipients: list('topRecipients', Slice.fromJson),
    );
  }
}

class MonthTotal {
  final String month; // 2026-12
  final double moneyIn;
  final double moneyOut;

  const MonthTotal(this.month, this.moneyIn, this.moneyOut);

  factory MonthTotal.fromJson(Map<String, dynamic> json) => MonthTotal(
    json['month'] as String,
    (json['moneyIn'] as num).toDouble(),
    (json['moneyOut'] as num).toDouble(),
  );
}

class Slice {
  final String label;
  final double amount;

  const Slice(this.label, this.amount);

  factory Slice.fromJson(Map<String, dynamic> json) =>
      Slice(json['label'] as String, (json['amount'] as num).toDouble());
}
