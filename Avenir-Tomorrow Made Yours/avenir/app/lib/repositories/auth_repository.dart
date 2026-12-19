import '../data/api_client.dart';
import '../data/token_storage.dart';

/// Data access for login: the login endpoint and the saved token.
class AuthRepository {
  final ApiClient _client = ApiClient();
  final TokenStorage _tokenStorage = TokenStorage();

  /// POST /auth/login. Returns the token.
  Future<String> login(String email, String password) async {
    final body = await _client.post('/auth/login', {
      'email': email,
      'password': password,
    }, withToken: false);
    return body['token'] as String;
  }

  /// POST /auth/register. Creates the customer and returns a token.
  Future<String> register({
    required String name,
    required String email,
    required String phone,
    required String password,
  }) async {
    final body = await _client.post('/auth/register', {
      'name': name,
      'email': email,
      'phone': phone,
      'password': password,
    }, withToken: false);
    return body['token'] as String;
  }

  Future<void> saveToken(String token) => _tokenStorage.save(token);

  Future<String?> readToken() => _tokenStorage.read();

  Future<void> clearToken() => _tokenStorage.clear();
}
