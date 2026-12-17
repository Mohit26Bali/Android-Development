import 'category.dart';

// The figures behind the charts (AnalyticsResponse)
class Analytics {
  final double total;
  final List<MemberSpend> paid; // group: how much each member paid
  final List<MemberSpend> used; // group: how much each member used
  final double myShareTotal; // personal: what the expenses cost me
  final List<ExpenseSpend> myShare;
  final double myPaidTotal; // personal: what I paid out
  final List<ExpenseSpend> myPaid;
  final List<CategorySpend> byCategory; // the group, by kind of expense
  final List<CategorySpend> myByCategory; // my share, by kind of expense

  const Analytics({
    required this.total,
    required this.paid,
    required this.used,
    required this.myShareTotal,
    required this.myShare,
    required this.myPaidTotal,
    required this.myPaid,
    required this.byCategory,
    required this.myByCategory,
  });

  factory Analytics.fromJson(Map<String, dynamic> json) {
    List<MemberSpend> people(String key) => (json[key] as List)
        .map((item) => MemberSpend.fromJson(item as Map<String, dynamic>))
        .toList();
    List<ExpenseSpend> expenses(String key) => (json[key] as List)
        .map((item) => ExpenseSpend.fromJson(item as Map<String, dynamic>))
        .toList();

    List<CategorySpend> kinds(String key) => (json[key] as List)
        .map((item) => CategorySpend.fromJson(item as Map<String, dynamic>))
        .toList();

    return Analytics(
      total: (json['total'] as num).toDouble(),
      paid: people('paid'),
      used: people('used'),
      myShareTotal: (json['myShareTotal'] as num).toDouble(),
      myShare: expenses('myShare'),
      myPaidTotal: (json['myPaidTotal'] as num).toDouble(),
      myPaid: expenses('myPaid'),
      byCategory: kinds('byCategory'),
      myByCategory: kinds('myByCategory'),
    );
  }
}

// One person's slice of the group chart
class MemberSpend {
  final int memberId;
  final String memberName;
  final double amount;
  final double percent; // of the total

  const MemberSpend({
    required this.memberId,
    required this.memberName,
    required this.amount,
    required this.percent,
  });

  factory MemberSpend.fromJson(Map<String, dynamic> json) {
    return MemberSpend(
      memberId: json['memberId'] as int,
      memberName: json['memberName'] as String,
      amount: (json['amount'] as num).toDouble(),
      percent: (json['percent'] as num).toDouble(),
    );
  }
}

// One category's slice of a chart
class CategorySpend {
  final Category category;
  final double amount;
  final double percent;

  const CategorySpend({
    required this.category,
    required this.amount,
    required this.percent,
  });

  factory CategorySpend.fromJson(Map<String, dynamic> json) {
    return CategorySpend(
      category: Category.fromApi(json['category'] as String?),
      amount: (json['amount'] as num).toDouble(),
      percent: (json['percent'] as num).toDouble(),
    );
  }
}

// One expense's slice of a personal chart ("Others" has no id)
class ExpenseSpend {
  final int? expenseId;
  final String description;
  final double amount;
  final double percent; // of that chart's total

  const ExpenseSpend({
    required this.expenseId,
    required this.description,
    required this.amount,
    required this.percent,
  });

  factory ExpenseSpend.fromJson(Map<String, dynamic> json) {
    return ExpenseSpend(
      expenseId: json['expenseId'] as int?,
      description: json['description'] as String,
      amount: (json['amount'] as num).toDouble(),
      percent: (json['percent'] as num).toDouble(),
    );
  }
}
