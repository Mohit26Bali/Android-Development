import '../models/user_session.dart';
import '../services/api_service.dart';
import '../services/token_storage.dart';

/// Everything about the login: the server call and the saved token.
/// The view model does not need to know where either one lives.
class AuthRepository {
  final ApiService _api = ApiService();
  final TokenStorage _tokenStorage = TokenStorage();

  /// Logs in, keeps the token and returns who the user is.
  Future<UserSession?> login(String email, String password) async {
    final token = await _api.login(email, password);
    await _tokenStorage.save(token);
    return UserSession.fromToken(token);
  }

  /// The user from the saved token, or null if there is none or it expired.
  Future<UserSession?> restoreSession() async {
    final token = await _tokenStorage.read();
    final user = token == null ? null : UserSession.fromToken(token);
    if (user == null) await _tokenStorage.clear();
    return user;
  }

  Future<void> logout() => _tokenStorage.clear();
}
