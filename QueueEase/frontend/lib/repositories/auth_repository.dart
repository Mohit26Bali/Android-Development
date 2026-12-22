import '../data/api_client.dart';
import '../models/auth_user.dart';

/// The result of a successful login/register: who you are and the JWT to send from now on.
class AuthResult {
  final AuthUser user;
  final String token;
  const AuthResult(this.user, this.token);
}

/// What the rest of the app may ask of the auth data. The real implementation talks to the API;
/// a test can supply a fake with the same methods.
abstract interface class AuthRepository {
  Future<AuthResult> login(String mobile, String password);
  Future<AuthResult> register(String name, String mobile, String password);
  Future<AuthUser> me();
}


/// Sign-in endpoints. Only calls the API and parses JSON into models.
class ApiAuthRepository implements AuthRepository {
  final ApiClient _api;
  ApiAuthRepository(this._api);

  @override
  Future<AuthResult> login(String mobile, String password) async =>
      _result(await _api.post('/auth/login', {'mobile': mobile, 'password': password}));

  @override
  Future<AuthResult> register(String name, String mobile, String password) async =>
      _result(await _api.post('/auth/register', {'name': name, 'mobile': mobile, 'password': password}));

  @override
  Future<AuthUser> me() async => AuthUser.fromJson(await _api.get('/auth/me'));

  AuthResult _result(dynamic json) => AuthResult(AuthUser.fromJson(json['user']), json['token']);
}
