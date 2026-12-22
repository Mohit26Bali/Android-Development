import '../data/api_client.dart';
import '../models/auth_user.dart';

/// The result of a successful login, register or role switch: who you are (and your active role) plus the JWT.
class AuthResult {
  final AuthUser user;
  final String token;
  const AuthResult(this.user, this.token);
}

/// What the rest of the app may ask of the auth data. The real implementation talks to the API;
/// a test can supply a fake with the same methods.
abstract interface class AuthRepository {
  Future<AuthResult> login(String email, String password);
  Future<AuthResult> register(String name, String email, String flat, String password);
  Future<AuthUser> me();
  Future<AuthResult> switchRole(UserRole role);
}


/// Sign-in endpoints. Only calls the API and parses JSON into models.
class ApiAuthRepository implements AuthRepository {
  final ApiClient _api;
  ApiAuthRepository(this._api);

  @override
  Future<AuthResult> login(String email, String password) async => _result(await _api.post('/auth/login', {'email': email, 'password': password}));

  @override
  Future<AuthResult> register(String name, String email, String flat, String password) async =>
      _result(await _api.post('/auth/register', {'name': name, 'email': email, 'flat': flat, 'password': password}));

  @override
  Future<AuthUser> me() async => AuthUser.fromJson(await _api.get('/auth/me'));

  /// Demo role toggle: the server returns a NEW token acting as [role] (403 unless the account holds that role).
  @override
  Future<AuthResult> switchRole(UserRole role) async => _result(await _api.post('/auth/switch-role', {'role': AuthUser.roleName(role)}));

  AuthResult _result(dynamic json) => AuthResult(AuthUser.fromJson(json['user']), json['token']);
}
