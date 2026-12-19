import '../data/api_client.dart';
import '../models/beneficiary.dart';

/// Data access for saved payees.
class BeneficiaryRepository {
  final ApiClient _client = ApiClient();

  /// GET /beneficiaries
  Future<List<Beneficiary>> getAll() async {
    final body = await _client.get('/beneficiaries') as List<dynamic>;
    return body.map((json) => Beneficiary.fromJson(json)).toList();
  }

  /// POST /beneficiaries
  Future<Beneficiary> add(String accountNumber, String nickname) async {
    final body = await _client.post('/beneficiaries', {
      'accountNumber': accountNumber,
      'nickname': nickname,
    });
    return Beneficiary.fromJson(body);
  }

  /// DELETE /beneficiaries/{id}
  Future<void> delete(int id) => _client.delete('/beneficiaries/$id');
}
