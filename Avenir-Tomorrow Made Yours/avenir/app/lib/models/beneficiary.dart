/// A saved payee, as returned by GET /api/beneficiaries.
class Beneficiary {
  final int beneficiaryId;
  final String nickname;
  final String accountNumber;
  final String holderName;

  const Beneficiary({
    required this.beneficiaryId,
    required this.nickname,
    required this.accountNumber,
    required this.holderName,
  });

  factory Beneficiary.fromJson(Map<String, dynamic> json) {
    return Beneficiary(
      beneficiaryId: json['beneficiaryId'] as int,
      nickname: json['nickname'] as String,
      accountNumber: json['accountNumber'] as String,
      holderName: json['holderName'] as String,
    );
  }
}
