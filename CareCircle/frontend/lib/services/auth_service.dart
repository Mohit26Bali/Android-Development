import '../data/api_client.dart';
import '../data/local_storage.dart';
import '../models/profile.dart';
import '../repositories/auth_repository.dart';

/// Session logic: who can sign in, signing in with a PIN, remembering the session on the device and restoring it at launch.
class AuthService {
  final AuthRepository _repo;
  final ApiClient _api;
  final LocalStorage _storage;
  AuthService(this._repo, this._api, this._storage);

  /// Loads a saved token into the HTTP client. Call once at startup, before the first request.
  void loadSavedToken() => _api.token = _storage.token;

  Future<List<Profile>> profiles() => _repo.profiles();

  /// App start: if a token was saved, confirm it is still valid with GET /api/auth/me.
  /// Returns the signed-in member, or null when there is no (valid) session.
  Future<Profile?> restoreSession() async {
    if (_api.token == null) return null;
    try {
      final me = await _repo.me();
      await _storage.saveSession(_api.token!, me.toJson());
      return me;
    } on ApiException catch (e) {
      if (e.isNetwork) {
        // Server unreachable: trust the saved session so the app can still open (it shows an offline banner).
        final cached = _storage.userJson;
        return cached == null ? null : Profile.fromJson(cached);
      }
      await signOut(); // token rejected
      return null;
    }
  }

  /// Throws [ApiException] (401 wrong PIN, 429 locked out).
  Future<Profile> login(int memberId, String pin) async {
    final result = await _repo.login(memberId, pin);
    _api.token = result.token;
    await _storage.saveSession(result.token, result.member.toJson());
    return result.member;
  }

  Future<void> signOut() async {
    _api.token = null;
    await _storage.clearSession();
  }
}
