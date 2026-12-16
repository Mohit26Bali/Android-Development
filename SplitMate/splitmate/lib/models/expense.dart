// One expense, as sent by the backend (ExpenseResponse)
class Expense {
  final int id;
  final String description;
  final double amount;
  final int paidByMemberId;
  final String paidByName;
  final DateTime expenseDate;
  final List<Share> shares;
  final bool settlement; // a payback, not a purchase

  const Expense({
    required this.id,
    required this.description,
    required this.amount,
    required this.paidByMemberId,
    required this.paidByName,
    required this.expenseDate,
    required this.shares,
    this.settlement = false,
  });

  factory Expense.fromJson(Map<String, dynamic> json) {
    return Expense(
      id: json['id'] as int,
      description: json['description'] as String,
      // JSON may give 300 (int) or 33.34 (double); num covers both
      amount: (json['amount'] as num).toDouble(),
      paidByMemberId: json['paidByMemberId'] as int,
      paidByName: json['paidByName'] as String,
      expenseDate: DateTime.parse(json['expenseDate'] as String),
      shares: (json['shares'] as List)
          .map((item) => Share.fromJson(item as Map<String, dynamic>))
          .toList(),
      settlement: json['settlement'] as bool? ?? false,
    );
  }
}

// One participant's part of an expense
class Share {
  final int memberId;
  final String memberName;
  final double shareAmount;

  const Share({
    required this.memberId,
    required this.memberName,
    required this.shareAmount,
  });

  factory Share.fromJson(Map<String, dynamic> json) {
    return Share(
      memberId: json['memberId'] as int,
      memberName: json['memberName'] as String,
      shareAmount: (json['shareAmount'] as num).toDouble(),
    );
  }
}
