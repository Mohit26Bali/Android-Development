import '../data/api_client.dart';
import '../models/login_response.dart';
import '../repositories/auth_repository.dart';

// Logging in, signing up and out, and remembering who is logged in
class AuthService {
  final AuthRepository _repository;
  final ApiClient _api;

  AuthService(this._repository, this._api);

  // Kept in memory only, so closing the app logs you out
  LoginResponse? _user;

  LoginResponse? get user => _user;

  Future<LoginResponse> login(String email, String password) async {
    return _signedIn(await _repository.login(email.trim(), password));
  }

  // Creating an account also logs you in
  Future<LoginResponse> register(
      String name, String email, String password) async {
    return _signedIn(
        await _repository.register(name.trim(), email.trim(), password));
  }

  LoginResponse _signedIn(LoginResponse result) {
    // From now on, every request carries this token
    _api.token = result.token;
    _user = result;
    return result;
  }

  void logout() {
    _api.token = null;
    _user = null;
  }
}
