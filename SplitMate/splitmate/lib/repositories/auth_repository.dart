import '../data/api_client.dart';
import '../models/login_response.dart';

// Talks to the login endpoint and turns the JSON into a model
class AuthRepository {
  final ApiClient _api;

  AuthRepository(this._api);

  Future<LoginResponse> login(String email, String password) async {
    final json = await _api.post('/auth/login', {
      'email': email,
      'password': password,
    });

    return LoginResponse.fromJson(json as Map<String, dynamic>);
  }
}
