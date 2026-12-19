/// One transfer. A customer's history has a type (DEBIT or CREDIT); the
/// admin list has the two account ids instead.
class BankTransaction {
  final int transactionId;
  final DateTime date;
  final double amount;
  final String description;
  final String status;
  final String? type;
  final String kind; // TRANSFER, DEPOSIT or WITHDRAWAL
  final String? otherAccount; // the other side of a transfer
  final int? fromAccountId;
  final int? toAccountId;

  const BankTransaction({
    required this.transactionId,
    required this.date,
    required this.amount,
    required this.description,
    required this.status,
    this.type,
    this.kind = 'TRANSFER',
    this.otherAccount,
    this.fromAccountId,
    this.toAccountId,
  });

  bool get isDebit => type == 'DEBIT';

  /// The small label under the amount: "card payment", "loan installment"...
  String get kindLabel => kind.toLowerCase().replaceAll('_', ' ');

  /// What to call it when no note was written.
  String get title {
    if (description.isNotEmpty) return description;
    return switch (kind) {
      'DEPOSIT' => 'Deposit',
      'WITHDRAWAL' => 'Withdrawal',
      'CARD_PAYMENT' => 'Card payment',
      'FD_BOOKING' => 'Fixed deposit',
      'FD_PAYOUT' => 'Fixed deposit paid out',
      'LOAN_DISBURSAL' => 'Loan paid out',
      'LOAN_PAYMENT' => 'Loan installment',
      'BILL_PAYMENT' => 'Bill payment',
      'GOAL_DEPOSIT' => 'Saved for a goal',
      'GOAL_WITHDRAWAL' => 'Taken from a goal',
      _ => isDebit ? 'Money sent' : 'Money received',
    };
  }

  factory BankTransaction.fromJson(Map<String, dynamic> json) {
    return BankTransaction(
      transactionId: json['transactionId'] as int,
      date: DateTime.parse(json['date'] as String),
      amount: (json['amount'] as num).toDouble(),
      description: json['description'] as String? ?? '',
      status: json['status'] as String,
      type: json['type'] as String?,
      kind: (json['kind'] as String?) ?? 'TRANSFER',
      otherAccount: json['otherAccount'] as String?,
      fromAccountId: json['fromAccountId'] as int?,
      toAccountId: json['toAccountId'] as int?,
    );
  }
}
