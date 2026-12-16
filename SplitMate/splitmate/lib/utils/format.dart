import 'package:intl/intl.dart';

final _money = NumberFormat.currency(locale: 'en_IN', symbol: '₹');
final _date = DateFormat('d MMM yyyy');

// ₹12,480.00
String money(double amount) => _money.format(amount);

// 16 Dec 2026
String shortDate(DateTime date) => _date.format(date);
