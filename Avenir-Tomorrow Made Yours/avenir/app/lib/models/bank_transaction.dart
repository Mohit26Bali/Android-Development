/// One transfer. A customer's history has a type (DEBIT or CREDIT); the
/// admin list has the two account ids instead.
class BankTransaction {
  final int transactionId;
  final DateTime date;
  final double amount;
  final String description;
  final String status;
  final String? type;
  final int? fromAccountId;
  final int? toAccountId;

  const BankTransaction({
    required this.transactionId,
    required this.date,
    required this.amount,
    required this.description,
    required this.status,
    this.type,
    this.fromAccountId,
    this.toAccountId,
  });

  bool get isDebit => type == 'DEBIT';

  factory BankTransaction.fromJson(Map<String, dynamic> json) {
    return BankTransaction(
      transactionId: json['transactionId'] as int,
      date: DateTime.parse(json['date'] as String),
      amount: (json['amount'] as num).toDouble(),
      description: json['description'] as String? ?? '',
      status: json['status'] as String,
      type: json['type'] as String?,
      fromAccountId: json['fromAccountId'] as int?,
      toAccountId: json['toAccountId'] as int?,
    );
  }
}
