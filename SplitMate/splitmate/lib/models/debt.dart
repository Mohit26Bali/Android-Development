// One payment that helps settle the group: "from" should pay "to" this amount
// (DebtResponse)
class Debt {
  final int fromMemberId;
  final String fromName;
  final int toMemberId;
  final String toName;
  final double amount;

  const Debt({
    required this.fromMemberId,
    required this.fromName,
    required this.toMemberId,
    required this.toName,
    required this.amount,
  });

  factory Debt.fromJson(Map<String, dynamic> json) {
    return Debt(
      fromMemberId: json['fromMemberId'] as int,
      fromName: json['fromName'] as String,
      toMemberId: json['toMemberId'] as int,
      toName: json['toName'] as String,
      amount: (json['amount'] as num).toDouble(),
    );
  }
}
