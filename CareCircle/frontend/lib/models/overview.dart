/// The backend's task counts for one member (or everyone): the Today dashboard numbers.
class Overview {
  final int dueToday, overdue, open, completed, completedToday;
  const Overview({required this.dueToday, required this.overdue, required this.open, required this.completed, required this.completedToday});
  factory Overview.fromJson(Map<String, dynamic> j) =>
      Overview(dueToday: j['dueToday'], overdue: j['overdue'], open: j['open'], completed: j['completed'], completedToday: j['completedToday']);
}
