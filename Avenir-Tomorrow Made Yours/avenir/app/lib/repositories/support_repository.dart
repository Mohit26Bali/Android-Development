import '../data/api_client.dart';
import '../models/support_request.dart';

/// Data access for "contact us" messages.
class SupportRepository {
  final ApiClient _client = ApiClient();

  /// GET /support
  Future<List<SupportRequest>> getAll() async {
    final body = await _client.get('/support') as List<dynamic>;
    return body.map((json) => SupportRequest.fromJson(json)).toList();
  }

  /// POST /support
  Future<void> send(String category, String subject, String message) =>
      _client.post('/support', {
        'category': category,
        'subject': subject,
        'message': message,
      });
}
