/// One kind of loan with its rate and limits, from GET /api/loans/types.
class LoanType {
  final String type; // PERSONAL, HOME, CAR or EDUCATION
  final String label;
  final String description;
  final double ratePercent;
  final double minAmount;
  final double maxAmount;
  final int minMonths;
  final int maxMonths;

  const LoanType({
    required this.type,
    required this.label,
    required this.description,
    required this.ratePercent,
    required this.minAmount,
    required this.maxAmount,
    required this.minMonths,
    required this.maxMonths,
  });

  factory LoanType.fromJson(Map<String, dynamic> json) {
    return LoanType(
      type: json['type'] as String,
      label: json['label'] as String,
      description: json['description'] as String,
      ratePercent: (json['ratePercent'] as num).toDouble(),
      minAmount: (json['minAmount'] as num).toDouble(),
      maxAmount: (json['maxAmount'] as num).toDouble(),
      minMonths: json['minMonths'] as int,
      maxMonths: json['maxMonths'] as int,
    );
  }
}
