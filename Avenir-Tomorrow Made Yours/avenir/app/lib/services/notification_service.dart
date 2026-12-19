import '../models/app_notification.dart';
import '../repositories/notification_repository.dart';

class NotificationService {
  final NotificationRepository _repository = NotificationRepository();

  Future<(int, List<AppNotification>)> getAll() => _repository.getAll();

  Future<void> markRead(int id) => _repository.markRead(id);

  Future<void> markAllRead() => _repository.markAllRead();
}
