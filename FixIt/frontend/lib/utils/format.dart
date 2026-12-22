import 'package:intl/intl.dart';

// Date and time formatting shared by every screen.
final _dt = DateFormat('d MMM, h:mm a');
final _d = DateFormat('EEE, d MMM');

String fmtDateTime(DateTime d) => _dt.format(d);
String fmtDate(DateTime d) => _d.format(d);

/// "5m ago", "3h ago", "2d ago".
String fmtAgo(DateTime d) {
  final diff = DateTime.now().difference(d);
  if (diff.inMinutes < 1) return 'just now';
  if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
  if (diff.inHours < 24) return '${diff.inHours}h ago';
  return '${diff.inDays}d ago';
}

/// SLA text: "Due in 5h", "Due in 2d 3h", or "Overdue by 6h".
String fmtSla(DateTime due) {
  final diff = due.difference(DateTime.now());
  final abs = diff.abs();
  final text = abs.inDays >= 1 ? '${abs.inDays}d ${abs.inHours % 24}h' : abs.inHours >= 1 ? '${abs.inHours}h ${abs.inMinutes % 60}m' : '${abs.inMinutes}m';
  return diff.isNegative ? 'Overdue by $text' : 'Due in $text';
}
