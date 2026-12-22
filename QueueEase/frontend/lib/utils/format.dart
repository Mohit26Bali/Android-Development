import 'package:intl/intl.dart';

// Date and time formatting shared by every screen.
final _time = DateFormat('h:mm a');
final _dayLong = DateFormat('EEE, d MMM');

String fmtTime(DateTime d) => _time.format(d);

/// "Today", "Tomorrow", or "Fri, 26 Dec".
String fmtDay(DateTime d) {
  final today = DateTime.now();
  final diff = DateTime(d.year, d.month, d.day).difference(DateTime(today.year, today.month, today.day)).inDays;
  return diff == 0 ? 'Today' : diff == 1 ? 'Tomorrow' : _dayLong.format(d);
}

/// "Today · 2:30 PM"
String fmtWhen(DateTime d) => '${fmtDay(d)} · ${fmtTime(d)}';

/// 105 -> "1h 45m", 40 -> "40 min".
String fmtMinutes(int m) => m < 60 ? '$m min' : '${m ~/ 60}h${m % 60 == 0 ? '' : ' ${m % 60}m'}';

/// "in 2h 15m", "in 3 days", "now" - for the countdown on upcoming tickets.
String fmtCountdown(DateTime start) {
  final d = start.difference(DateTime.now());
  if (d.isNegative) return 'now';
  if (d.inDays >= 1) return 'in ${d.inDays} day${d.inDays == 1 ? '' : 's'}';
  if (d.inHours >= 1) return 'in ${d.inHours}h ${d.inMinutes % 60}m';
  return 'in ${d.inMinutes} min';
}
