/// Dashboard counts from GET /api/maintenance-requests/summary (scoped to the caller's role).
class Overview {
  final int open, inProgress, onHold, resolved, total, urgentOpen, slaBreached, resolvedThisWeek;
  const Overview({required this.open, required this.inProgress, required this.onHold, required this.resolved, required this.total,
      required this.urgentOpen, required this.slaBreached, required this.resolvedThisWeek});
  factory Overview.fromJson(Map<String, dynamic> j) => Overview(
      open: j['open'], inProgress: j['inProgress'], onHold: j['onHold'], resolved: j['resolved'], total: j['total'],
      urgentOpen: j['urgentOpen'], slaBreached: j['slaBreached'], resolvedThisWeek: j['resolvedThisWeek']);

  int countFor(String status) => switch (status) { 'OPEN' => open, 'IN_PROGRESS' => inProgress, 'ON_HOLD' => onHold, _ => resolved };
}
