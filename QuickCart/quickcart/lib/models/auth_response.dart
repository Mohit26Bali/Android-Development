class AuthResponse {
  final String token;
  final String tokenType;
  final int userId;
  final String name;
  final String email;
  final String role;

  AuthResponse({
    required this.token,
    required this.tokenType,
    required this.userId,
    required this.name,
    required this.email,
    required this.role,
  });

  factory AuthResponse.fromJson(Map<String, dynamic> json) {
    return AuthResponse(
      token: json['token'] as String,
      tokenType: json['tokenType'] as String,
      userId: (json['userId'] as num).toInt(),
      name: json['name'] as String,
      email: json['email'] as String,
      role: json['role'] as String,
    );
  }

  bool get isAdmin => role == 'ADMIN';

  bool get isCustomer => role == 'CUSTOMER';
}
