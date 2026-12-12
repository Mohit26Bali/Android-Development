import 'dart:convert';

/// The logged-in user, read from the JWT that the backend issued.
class UserSession {
  final String name;
  final String email;
  final String role;

  const UserSession({
    required this.name,
    required this.email,
    required this.role,
  });

  bool get isAdmin => role == 'ADMIN';

  /// Reads the user from a token. Returns null if it is unreadable or expired.
  /// The app only reads it; the backend checks the signature on every request.
  static UserSession? fromToken(String token) {
    try {
      final payload = jsonDecode(
        utf8.decode(base64Url.decode(base64Url.normalize(token.split('.')[1]))),
      ) as Map<String, dynamic>;

      final expiry = DateTime.fromMillisecondsSinceEpoch(
        (payload['exp'] as num).toInt() * 1000,
      );
      if (expiry.isBefore(DateTime.now())) return null;

      return UserSession(
        name: payload['name'] as String,
        email: payload['sub'] as String,
        role: payload['role'] as String,
      );
    } catch (_) {
      return null;
    }
  }
}
