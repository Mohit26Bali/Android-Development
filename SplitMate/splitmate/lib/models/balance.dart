import '../utils/format.dart';

// One member's balance, as sent by the backend (BalanceResponse)
class Balance {
  final int memberId;
  final String memberName;
  final double totalPaid;
  final double totalShare;
  final double paidBack; // payments this member made
  final double received; // payments made to this member
  final double balance; // positive: gets back, negative: owes

  const Balance({
    required this.memberId,
    required this.memberName,
    required this.totalPaid,
    required this.totalShare,
    this.paidBack = 0,
    this.received = 0,
    required this.balance,
  });

  factory Balance.fromJson(Map<String, dynamic> json) {
    return Balance(
      memberId: json['memberId'] as int,
      memberName: json['memberName'] as String,
      totalPaid: (json['totalPaid'] as num).toDouble(),
      totalShare: (json['totalShare'] as num).toDouble(),
      paidBack: (json['paidBack'] as num? ?? 0).toDouble(),
      received: (json['received'] as num? ?? 0).toDouble(),
      balance: (json['balance'] as num).toDouble(),
    );
  }

  // The wording shown on screen
  String get label {
    if (balance > 0) return 'gets back ${money(balance)}'; // alwyas show 2 decimal places
    if (balance < 0) return 'owes ${money(balance.abs())}';
    return 'settled up';
  }
}
