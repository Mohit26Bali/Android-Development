import 'category.dart';
import 'split_type.dart';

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
  final SplitType splitType; // how it was divided
  final bool edited; // changed after it was saved
  final Category category; // what it was for

  const Expense({
    required this.id,
    required this.description,
    required this.amount,
    required this.paidByMemberId,
    required this.paidByName,
    required this.expenseDate,
    required this.shares,
    this.settlement = false,
    this.splitType = SplitType.equal,
    this.edited = false,
    this.category = Category.other,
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
      splitType: SplitType.fromApi(json['splitType'] as String?),
      edited: json['edited'] as bool? ?? false,
      category: Category.fromApi(json['category'] as String?),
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
