/// A walk-in token. state: WAITING | YOUR_TURN | DONE | CANCELLED (computed by the backend from the live counter).
class QueueToken {
  final int id, providerId, tokenNumber, nowServing, ahead, waitMinutes;
  final String providerName, providerCategory, imageSlug, state;
  final DateTime issuedAt;
  const QueueToken({required this.id, required this.providerId, required this.providerName, required this.providerCategory,
      required this.imageSlug, required this.tokenNumber, required this.nowServing, required this.ahead,
      required this.waitMinutes, required this.state, required this.issuedAt});
  factory QueueToken.fromJson(Map<String, dynamic> j) => QueueToken(
      id: j['id'], providerId: j['providerId'], providerName: j['providerName'], providerCategory: j['providerCategory'],
      imageSlug: j['imageSlug'] ?? '', tokenNumber: j['tokenNumber'], nowServing: j['nowServing'], ahead: j['ahead'],
      waitMinutes: j['waitMinutes'], state: j['state'], issuedAt: DateTime.parse(j['issuedAt']));

  bool get live => state == 'WAITING' || state == 'YOUR_TURN';
  String get photo => 'assets/images/providers/$imageSlug.jpg';
}
