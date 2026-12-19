/// A fixed deposit, as returned by GET /api/deposits.
class TermDeposit {
  final int depositId;
  final int accountId;
  final String accountNumber;
  final double principal;
  final double ratePercent;
  final int months;
  final DateTime maturityDate;
  final double maturityAmount;
  final bool isClosed;
  final bool isMatured;
  final double? payoutAmount;

  const TermDeposit({
    required this.depositId,
    required this.accountId,
    required this.accountNumber,
    required this.principal,
    required this.ratePercent,
    required this.months,
    required this.maturityDate,
    required this.maturityAmount,
    required this.isClosed,
    required this.isMatured,
    required this.payoutAmount,
  });

  factory TermDeposit.fromJson(Map<String, dynamic> json) {
    return TermDeposit(
      depositId: json['depositId'] as int,
      accountId: json['accountId'] as int,
      accountNumber: json['accountNumber'] as String,
      principal: (json['principal'] as num).toDouble(),
      ratePercent: (json['ratePercent'] as num).toDouble(),
      months: json['months'] as int,
      maturityDate: DateTime.parse(json['maturityDate'] as String),
      maturityAmount: (json['maturityAmount'] as num).toDouble(),
      isClosed: json['status'] == 'CLOSED',
      isMatured: json['matured'] as bool,
      payoutAmount: (json['payoutAmount'] as num?)?.toDouble(),
    );
  }
}

/// One line of the deposit rate table.
class DepositRate {
  final int months;
  final double ratePercent;

  const DepositRate(this.months, this.ratePercent);

  factory DepositRate.fromJson(Map<String, dynamic> json) => DepositRate(
    json['months'] as int,
    (json['ratePercent'] as num).toDouble(),
  );
}
