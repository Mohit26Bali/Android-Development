/// A bank account as returned by GET /api/accounts.
class Account {
  final int accountId;
  final String accountNumber;
  final String accountHolderName;
  final String accountType;
  final double balance; // for display only; the server does the maths
  final String status;

  const Account({
    required this.accountId,
    required this.accountNumber,
    required this.accountHolderName,
    required this.accountType,
    required this.balance,
    required this.status,
  });

  /// Turns the JSON from the server into a Dart object.
  factory Account.fromJson(Map<String, dynamic> json) {
    return Account(
      accountId: json['accountId'] as int,
      accountNumber: json['accountNumber'] as String,
      accountHolderName: json['accountHolderName'] as String,
      accountType: json['accountType'] as String,
      balance: (json['balance'] as num).toDouble(),
      status: json['status'] as String,
    );
  }
}
