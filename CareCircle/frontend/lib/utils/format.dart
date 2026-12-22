import 'package:intl/intl.dart';
import '../models/task.dart';

// Display formatting only: no business rules.
final _day = DateFormat('EEE, d MMM');
final _dt = DateFormat('d MMM, h:mm a');

String fmtDay(DateTime d) => _day.format(d);
String fmtDateTime(DateTime d) => _dt.format(d);

/// Friendly due text: "Overdue by 2 days", "Today", "Tomorrow", "Thu, 25 Dec".
String dueText(Task t) {
  final n = t.daysUntilDue;
  if (t.done) return t.completedAt == null ? 'Done' : 'Done ${fmtAgo(t.completedAt!)}';
  if (n < 0) return n == -1 ? 'Overdue by a day' : 'Overdue by ${-n} days';
  if (n == 0) return 'Due today';
  if (n == 1) return 'Due tomorrow';
  return 'Due ${fmtDay(t.dueDate)}';
}

/// "Good morning" / "Good afternoon" / "Good evening" for the current hour.
String greeting() {
  final h = DateTime.now().hour;
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/// Today's date as "Tue 5 Jan".
String fmtToday() => DateFormat('EEE d MMM').format(DateTime.now());

String fmtAgo(DateTime d) {
  final diff = DateTime.now().difference(d);
  if (diff.inMinutes < 1) return 'just now';
  if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
  if (diff.inHours < 24) return '${diff.inHours}h ago';
  return '${diff.inDays}d ago';
}
