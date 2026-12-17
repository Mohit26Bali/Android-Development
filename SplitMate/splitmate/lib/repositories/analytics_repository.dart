import '../data/api_client.dart';
import '../models/analytics.dart';

// The spending figures for the pie chart
class AnalyticsRepository {
  final ApiClient _api;

  AnalyticsRepository(this._api);

  Future<Analytics> getAnalytics(int groupId) async {
    final json = await _api.get('/groups/$groupId/analytics');
    return Analytics.fromJson(json as Map<String, dynamic>);
  }
}
