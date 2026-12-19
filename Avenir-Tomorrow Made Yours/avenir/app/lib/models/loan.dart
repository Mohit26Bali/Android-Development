/// A personal loan, as returned by GET /api/loans.
class Loan {
  final int loanId;
  final String type; // PERSONAL, HOME, CAR or EDUCATION
  final int accountId;
  final String accountNumber;
  final double principal;
  final double ratePercent;
  final int months;
  final double emi;
  final int paidInstallments;
  final double remaining;
  final bool isClosed;

  const Loan({
    required this.loanId,
    required this.type,
    required this.accountId,
    required this.accountNumber,
    required this.principal,
    required this.ratePercent,
    required this.months,
    required this.emi,
    required this.paidInstallments,
    required this.remaining,
    required this.isClosed,
  });

  /// "Home loan", "Car loan"...
  String get typeLabel =>
      '${type[0]}${type.substring(1).toLowerCase()} loan';

  factory Loan.fromJson(Map<String, dynamic> json) {
    return Loan(
      loanId: json['loanId'] as int,
      type: (json['type'] as String?) ?? 'PERSONAL',
      accountId: json['accountId'] as int,
      accountNumber: json['accountNumber'] as String,
      principal: (json['principal'] as num).toDouble(),
      ratePercent: (json['ratePercent'] as num).toDouble(),
      months: json['months'] as int,
      emi: (json['emi'] as num).toDouble(),
      paidInstallments: json['paidInstallments'] as int,
      remaining: (json['remaining'] as num).toDouble(),
      isClosed: json['status'] == 'CLOSED',
    );
  }
}
