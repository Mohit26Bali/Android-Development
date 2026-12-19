import '../data/api_client.dart';
import '../models/insights.dart';

/// Data access for the spending insights.
class InsightsRepository {
  final ApiClient _client = ApiClient();

  /// GET /insights
  Future<Insights> get() async =>
      Insights.fromJson(await _client.get('/insights'));
}
