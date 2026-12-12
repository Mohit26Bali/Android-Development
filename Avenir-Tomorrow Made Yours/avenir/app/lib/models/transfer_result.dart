/// The server's confirmation of a successful transfer.
class TransferResult {
  final int transactionId;
  final double amount;
  final String status;
  final String message;

  const TransferResult({
    required this.transactionId,
    required this.amount,
    required this.status,
    required this.message,
  });

  factory TransferResult.fromJson(Map<String, dynamic> json) {
    return TransferResult(
      transactionId: json['transactionId'] as int,
      amount: (json['amount'] as num).toDouble(),
      status: json['status'] as String,
      message: json['message'] as String,
    );
  }
}
