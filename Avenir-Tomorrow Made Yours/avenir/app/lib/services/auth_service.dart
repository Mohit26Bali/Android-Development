import '../models/user_session.dart';
import '../repositories/auth_repository.dart';

/// The rules of a login session.
class AuthService {
  final AuthRepository _repository = AuthRepository();

  /// Get a token, keep it, and read from it who the user is.
  Future<UserSession?> login(String email, String password) async {
    final token = await _repository.login(email, password);
    await _repository.saveToken(token);
    return UserSession.fromToken(token);
  }

  /// Sign up, then behave exactly like a login.
  Future<UserSession?> register({
    required String name,
    required String email,
    required String phone,
    required String password,
  }) async {
    final token = await _repository.register(
      name: name,
      email: email,
      phone: phone,
      password: password,
    );
    await _repository.saveToken(token);
    return UserSession.fromToken(token);
  }

  /// Stay logged in only while the saved token has not expired.
  Future<UserSession?> restoreSession() async {
    final token = await _repository.readToken();
    final user = token == null ? null : UserSession.fromToken(token);
    if (user == null) await _repository.clearToken();
    return user;
  }

  Future<void> logout() => _repository.clearToken();
}
