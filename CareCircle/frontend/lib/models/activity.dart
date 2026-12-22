/// One line of a task's history ("Meera created this", "Rahul completed this"...).
class Activity {
  final int id;
  final String action, actorName;
  final String? note;
  final DateTime createdAt;
  const Activity({required this.id, required this.action, this.note, required this.actorName, required this.createdAt});
  factory Activity.fromJson(Map<String, dynamic> j) =>
      Activity(id: j['id'], action: j['action'], note: j['note'], actorName: j['actorName'], createdAt: DateTime.parse(j['createdAt']));
}
