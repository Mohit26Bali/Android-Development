/// The live state of a provider's walk-in line today.
class QueueStatus {
  final int providerId, nowServing, lastIssued, waiting, waitMinutes, perCustomerMinutes;
  final String providerName;
  const QueueStatus({required this.providerId, required this.providerName, required this.nowServing, required this.lastIssued,
      required this.waiting, required this.waitMinutes, required this.perCustomerMinutes});
  factory QueueStatus.fromJson(Map<String, dynamic> j) => QueueStatus(
      providerId: j['providerId'], providerName: j['providerName'], nowServing: j['nowServing'], lastIssued: j['lastIssued'],
      waiting: j['waiting'], waitMinutes: j['waitMinutes'], perCustomerMinutes: j['perCustomerMinutes']);
}
