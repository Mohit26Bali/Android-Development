import '../models/expiry_status.dart';
import '../models/pantry_item.dart';

/// Formats 2.0 -> "2", 0.5 -> "0.5" so quantities look natural.
String fmtQty(double q) => q == q.roundToDouble() ? q.toInt().toString() : q.toStringAsFixed(2).replaceFirst(RegExp(r'0+$'), '');

/// "Expired 2 days ago", "Expires today", "Expires in 5 days", "No expiry".
String expiryLabel(PantryItem i) {
  final d = i.daysUntilExpiry;
  if (d == null || i.status == ExpiryStatus.noExpiry) return 'No expiry';
  if (d < -1) return 'Expired ${-d} days ago';
  if (d == -1) return 'Expired yesterday';
  if (d == 0) return 'Expires today';
  if (d == 1) return 'Expires tomorrow';
  return 'Expires in $d days';
}
