import '../models/support_request.dart';
import '../repositories/support_repository.dart';

/// Contact-us rules on the app side. The backend checks them all again.
class SupportService {
  final SupportRepository _repository = SupportRepository();

  Future<List<SupportRequest>> getAll() => _repository.getAll();

  Future<void> send(String category, String subject, String message) =>
      _repository.send(category, subject.trim(), message.trim());

  /// Null when the subject is acceptable, otherwise the reason.
  String? checkSubject(String? value) {
    final length = value?.trim().length ?? 0;
    if (length < 3) return 'Give your message a short title';
    if (length > 80) return 'Keep the title under 80 characters';
    return null;
  }

  /// Null when the message is acceptable, otherwise the reason.
  String? checkMessage(String? value) {
    final length = value?.trim().length ?? 0;
    if (length < 10) return 'Tell us a little more (10 characters or more)';
    if (length > 1000) return 'Keep it under 1000 characters';
    return null;
  }
}
