import '../data/api_client.dart';
import '../data/local_storage.dart';
import '../models/auth_user.dart';
import '../repositories/auth_repository.dart';

/// Session logic: signing in, remembering the session on the device, and restoring it at launch.
class AuthService {
  final AuthRepository _repo;
  final ApiClient _api;
  final LocalStorage _storage;
  AuthService(this._repo, this._api, this._storage);

  /// Loads a saved token into the HTTP client. Call once at startup, before the first request.
  void loadSavedToken() => _api.token = _storage.token;

  /// App start: if a token was saved, confirm it is still valid with GET /api/auth/me.
  /// Returns the signed-in user, or null when there is no (valid) session.
  Future<AuthUser?> restoreSession() async {
    if (_api.token == null) return null;
    try {
      final user = await _repo.me();
      await _storage.saveSession(_api.token!, user.toJson());
      return user;
    } on ApiException catch (e) {
      if (e.isNetwork) {
        // Server unreachable: trust the saved session so the app can still open (it shows an offline banner).
        final cached = _storage.userJson;
        return cached == null ? null : AuthUser.fromJson(cached);
      }
      await signOut(); // token rejected
      return null;
    }
  }

  Future<AuthUser> login(String mobile, String password) async => _establish(await _repo.login(mobile.trim(), password));

  Future<AuthUser> register(String name, String mobile, String password) async => _establish(await _repo.register(name.trim(), mobile.trim(), password));

  Future<void> signOut() async {
    _api.token = null;
    await _storage.clearSession();
  }

  Future<AuthUser> _establish(AuthResult r) async {
    _api.token = r.token;
    await _storage.saveSession(r.token, r.user.toJson());
    return r.user;
  }
}
