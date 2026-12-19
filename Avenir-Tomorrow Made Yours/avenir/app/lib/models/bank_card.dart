/// A debit card, as returned by GET /api/cards. Only the last 4 digits exist
/// on the phone: the server never sends the full number.
class BankCard {
  final int cardId;
  final int accountId;
  final String accountNumber;
  final String last4;
  final String holderName;
  final String expiry; // shown as MM/YY
  final bool isFrozen;
  final bool onlinePayments;
  final double dailyLimit;
  final double spentToday;

  const BankCard({
    required this.cardId,
    required this.accountId,
    required this.accountNumber,
    required this.last4,
    required this.holderName,
    required this.expiry,
    required this.isFrozen,
    required this.onlinePayments,
    required this.dailyLimit,
    required this.spentToday,
  });

  factory BankCard.fromJson(Map<String, dynamic> json) {
    // The server sends 2030-12-18; a card shows 12/30
    final parts = (json['expiry'] as String).split('-');
    return BankCard(
      cardId: json['cardId'] as int,
      accountId: json['accountId'] as int,
      accountNumber: json['accountNumber'] as String,
      last4: json['last4'] as String,
      holderName: json['holderName'] as String,
      expiry: '${parts[1]}/${parts[0].substring(2)}',
      isFrozen: json['status'] == 'FROZEN',
      onlinePayments: json['onlinePayments'] as bool,
      dailyLimit: (json['dailyLimit'] as num).toDouble(),
      spentToday: (json['spentToday'] as num).toDouble(),
    );
  }
}
