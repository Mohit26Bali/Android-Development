import 'package:intl/intl.dart';

/// 100000 becomes ₹1,00,000.00 (Indian grouping).
String formatMoney(double amount) =>
    NumberFormat.currency(locale: 'en_IN', symbol: '₹').format(amount);

/// 1000001001 becomes •••• 1001, so the full number is not on screen.
String maskAccountNumber(String number) =>
    number.length <= 4 ? number : '•••• ${number.substring(number.length - 4)}';

/// 13 Dec 2026, 12:19 AM
String formatDate(DateTime date) =>
    DateFormat('d MMM yyyy, h:mm a').format(date);
