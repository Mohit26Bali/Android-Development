import '../utils/constants.dart';

/// A maintenance request as returned by the API. The SLA, the ticket code and the legal next statuses are all computed by the backend.
class RepairRequest {
  final int id;
  final String code, title, description, category, location, priority, status, residentName, residentFlat;
  final DateTime createdAt, updatedAt, slaDueAt;
  final DateTime? resolvedAt;
  final DateTime? preferredVisitDate;
  final bool slaBreached;
  final List<String> allowedNext; // the legal next statuses, decided by the backend state machine

  const RepairRequest({
    required this.id, required this.code, required this.title, required this.description, required this.category, required this.location,
    required this.priority, required this.status, required this.residentName, required this.residentFlat, required this.createdAt,
    required this.updatedAt, required this.slaDueAt, this.resolvedAt, this.preferredVisitDate, required this.slaBreached, required this.allowedNext,
  });

  factory RepairRequest.fromJson(Map<String, dynamic> j) => RepairRequest(
        id: j['id'], code: j['code'], title: j['title'], description: j['description'], category: j['category'], location: j['location'],
        priority: j['priority'], status: j['status'], residentName: j['residentName'], residentFlat: j['residentFlat'],
        createdAt: DateTime.parse(j['createdAt']), updatedAt: DateTime.parse(j['updatedAt']), slaDueAt: DateTime.parse(j['slaDueAt']),
        resolvedAt: j['resolvedAt'] == null ? null : DateTime.parse(j['resolvedAt']),
        preferredVisitDate: j['preferredVisitDate'] == null ? null : DateTime.parse(j['preferredVisitDate']),
        slaBreached: j['slaBreached'], allowedNext: (j['allowedNextStatuses'] as List).cast<String>(),
      );

  bool get resolved => status == 'RESOLVED';
  String get photo => 'assets/images/categories/${categorySlug(category)}.jpg';
}
