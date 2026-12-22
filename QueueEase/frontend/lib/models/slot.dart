/// One bookable time window. state: AVAILABLE (bookable), BOOKED (someone has it), PASSED (already started).
class Slot {
  final int id;
  final DateTime start, end;
  final String state;
  const Slot({required this.id, required this.start, required this.end, required this.state});
  factory Slot.fromJson(Map<String, dynamic> j) =>
      Slot(id: j['id'], start: DateTime.parse(j['startTime']), end: DateTime.parse(j['endTime']), state: j['state']);
  bool get available => state == 'AVAILABLE';
  bool get passed => state == 'PASSED';
}
