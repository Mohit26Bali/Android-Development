import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config/api_config.dart';
import '../models/auth_response.dart';
import '../services/token_storage.dart';

// An error whose message is safe to show to the user
class AuthException implements Exception {
  final String message;

  const AuthException(this.message);

  @override
  String toString() => message;
}

class AuthRepository {
  static const String _baseUrl = '$apiBaseUrl/auth';

  final TokenStorage _tokenStorage = TokenStorage();

  Future<AuthResponse> login({
    required String email,
    required String password,
  }) async {
    final response = await http
        .post(
          Uri.parse('$_baseUrl/login'),
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode({'email': email, 'password': password}),
        )
        .timeout(const Duration(seconds: 15));

    if (response.statusCode == 200) {
      return _saveSession(response.body);
    }

    throw AuthException(switch (response.statusCode) {
      401 => 'Invalid email or password.',
      400 => 'Please check the email and password you entered.',
      _ => 'Login failed. Please try again.',
    });
  }

  Future<AuthResponse> register({
    required String name,
    required String email,
    required String password,
  }) async {
    final response = await http
        .post(
          Uri.parse('$_baseUrl/register'),
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode({
            'name': name,
            'email': email,
            'password': password,
          }),
        )
        .timeout(const Duration(seconds: 15));

    if (response.statusCode == 201) {
      return _saveSession(response.body);
    }

    throw AuthException(switch (response.statusCode) {
      409 => 'This email is already registered. Try logging in.',
      400 => 'Please check the details you entered.',
      _ => 'Registration failed. Please try again.',
    });
  }

  Future<AuthResponse> _saveSession(String body) async {
    final authResponse = AuthResponse.fromJson(
      jsonDecode(body) as Map<String, dynamic>,
    );

    await _tokenStorage.saveToken(authResponse.token);

    return authResponse;
  }

  // Rebuild the user from the saved JWT. The app only reads the token here;
  // the backend still checks its signature on every request.
  Future<AuthResponse?> restoreSession() async {
    final token = await _tokenStorage.getToken();

    if (token == null || token.isEmpty) {
      return null;
    }

    try {
      final payload =
          jsonDecode(
                utf8.decode(
                  base64Url.decode(base64Url.normalize(token.split('.')[1])),
                ),
              )
              as Map<String, dynamic>;

      final expiry = DateTime.fromMillisecondsSinceEpoch(
        (payload['exp'] as num).toInt() * 1000,
      );

      // Treat a token that is about to expire as expired
      if (expiry.isAfter(DateTime.now().add(const Duration(seconds: 30)))) {
        return AuthResponse(
          token: token,
          tokenType: 'Bearer',
          userId: (payload['userId'] as num).toInt(),
          name: payload['name'] as String,
          email: payload['sub'] as String,
          role: payload['role'] as String,
        );
      }
    } catch (_) {
      // Not a readable token: fall through and delete it
    }

    await _tokenStorage.clearToken();
    return null;
  }

  Future<String?> getToken() {
    return _tokenStorage.getToken();
  }

  Future<void> logout() async {
    await _tokenStorage.clearToken();
  }
}
