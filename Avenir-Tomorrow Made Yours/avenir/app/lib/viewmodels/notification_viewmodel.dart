import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/app_notification.dart';
import '../services/notification_service.dart';

/// The bell: how many are unread, and the list behind it.
class NotificationViewModel extends ChangeNotifier {
  final NotificationService _service = NotificationService();

  List<AppNotification> items = [];
  int unread = 0;
  bool isLoading = false;
  String? error;

  Future<void> load() async {
    isLoading = true;
    error = null;
    notifyListeners();

    try {
      final result = await _service.getAll();
      unread = result.$1;
      items = result.$2;
    } on ApiException catch (e) {
      error = e.message;
    } catch (_) {
      // The bell is a side feature: a strange answer must never break the app
      error = 'Could not read the notifications';
    }

    isLoading = false;
    notifyListeners();
  }

  Future<void> markRead(AppNotification n) async {
    if (n.isRead) return;
    try {
      await _service.markRead(n.id);
    } on ApiException {
      return; // the badge will correct itself on the next load
    }
    await load();
  }

  Future<void> markAllRead() async {
    try {
      await _service.markAllRead();
    } on ApiException {
      return;
    }
    await load();
  }

  /// On logout, so the next user never sees these.
  void clear() {
    items = [];
    unread = 0;
    error = null;
    notifyListeners();
  }
}
