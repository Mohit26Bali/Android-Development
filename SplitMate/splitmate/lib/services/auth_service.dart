import '../data/api_client.dart';
import '../models/login_response.dart';
import '../repositories/auth_repository.dart';

// Logging in and out, and remembering who is logged in
class AuthService {
  final AuthRepository _repository;
  final ApiClient _api;

  AuthService(this._repository, this._api);

  // Kept in memory only, so closing the app logs you out
  LoginResponse? _user;

  LoginResponse? get user => _user;

  Future<LoginResponse> login(String email, String password) async {
    final result = await _repository.login(email.trim(), password);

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
