/// One line of a request's audit trail (the creation row has no oldStatus).
class HistoryItem {
  final int id;
  final String? oldStatus;
  final String newStatus, changedByName, changedByRole;
  final String? note;
  final DateTime changedAt;
  const HistoryItem({required this.id, this.oldStatus, required this.newStatus, this.note, required this.changedAt, required this.changedByName, required this.changedByRole});
  factory HistoryItem.fromJson(Map<String, dynamic> j) => HistoryItem(
      id: j['id'], oldStatus: j['oldStatus'], newStatus: j['newStatus'], note: j['note'], changedAt: DateTime.parse(j['changedAt']),
      changedByName: j['changedByName'], changedByRole: j['changedByRole']);
}
