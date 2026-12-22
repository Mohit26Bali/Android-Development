/// Strips the time from a date (so "today" compares equal no matter the hour).
DateTime dateOnly(DateTime d) => DateTime(d.year, d.month, d.day);
