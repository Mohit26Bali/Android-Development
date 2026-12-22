import '../data/api_client.dart';
import '../models/profile.dart';

/// The result of a successful PIN login: who signed in plus the JWT.
class AuthResult {
  final Profile member;
  final String token;
  const AuthResult(this.member, this.token);
}

/// What the rest of the app may ask of the auth data. The real implementation talks to the API;
/// a test can supply a fake with the same methods.
abstract interface class AuthRepository {
  Future<List<Profile>> profiles();
  Future<AuthResult> login(int memberId, String pin);
  Future<Profile> me();
}


/// Sign-in endpoints. Only calls the API and parses JSON into models.
class ApiAuthRepository implements AuthRepository {
  final ApiClient _api;
  ApiAuthRepository(this._api);

  /// Public: the "who's using the app?" cards.
  @override
  Future<List<Profile>> profiles() async => ((await _api.get('/auth/profiles')) as List).map((e) => Profile.fromJson(e)).toList();

  /// Throws 401 for a wrong PIN and 429 when the profile is locked out.
  @override
  Future<AuthResult> login(int memberId, String pin) async {
    final json = await _api.post('/auth/login', {'memberId': memberId, 'pin': pin});
    return AuthResult(Profile.fromJson(json['member']), json['token']);
  }

  @override
  Future<Profile> me() async => Profile.fromJson(await _api.get('/auth/me'));
}
