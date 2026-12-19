import '../data/api_client.dart';
import '../models/bill_category.dart';

/// Data access for bill payments.
class BillRepository {
  final ApiClient _client = ApiClient();

  /// GET /bills/categories
  Future<List<BillCategory>> getCategories() async {
    final body = await _client.get('/bills/categories') as List<dynamic>;
    return body.map((json) => BillCategory.fromJson(json)).toList();
  }

  /// POST /bills/pay
  Future<void> pay({
    required int accountId,
    required String category,
    required String provider,
    required String reference,
    required String amount,
    required String password,
  }) => _client.post('/bills/pay', {
    'accountId': accountId,
    'category': category,
    'provider': provider,
    'reference': reference,
    'amount': amount,
    'password': password,
  });
}
