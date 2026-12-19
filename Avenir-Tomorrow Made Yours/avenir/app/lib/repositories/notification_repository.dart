import '../data/api_client.dart';
import '../models/app_notification.dart';

/// Data access for notifications.
class NotificationRepository {
  final ApiClient _client = ApiClient();

  /// GET /notifications: the unread count and the latest messages
  Future<(int, List<AppNotification>)> getAll() async {
    final body = await _client.get('/notifications') as Map<String, dynamic>;
    final items = (body['notifications'] as List<dynamic>)
        .map((json) => AppNotification.fromJson(json))
        .toList();
    return ((body['unreadCount'] as num).toInt(), items);
  }

  /// POST /notifications/{id}/read
  Future<void> markRead(int id) => _client.post('/notifications/$id/read', {});

  /// POST /notifications/read-all
  Future<void> markAllRead() => _client.post('/notifications/read-all', {});
}
