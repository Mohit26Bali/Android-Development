import 'package:intl/intl.dart';

/// 100000 becomes €100,000.00.
String formatMoney(double amount) =>
    NumberFormat.currency(locale: 'en_IE', symbol: '€').format(amount);

/// 1000001001 becomes •••• 1001, so the full number is not on screen.
String maskAccountNumber(String number) =>
    number.length <= 4 ? number : '•••• ${number.substring(number.length - 4)}';

/// 13 Dec 2026, 12:19 AM
String formatDate(DateTime date) =>
    DateFormat('d MMM yyyy, h:mm a').format(date);

/// "Louis Martin" becomes "LM"; used inside round avatars.
String initials(String name) {
  final parts = name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty);
  if (parts.isEmpty) return '?';
  final letters = parts.take(2).map((p) => p[0].toUpperCase());
  return letters.join();
}

/// 18 Dec
String formatDay(DateTime date) => DateFormat('d MMM').format(date);
