// What the backend sends after login or sign-up (LoginResponse)
class LoginResponse {
  final String token;
  final int memberId;
  final String name;
  final String email;

  const LoginResponse({
    required this.token,
    required this.memberId,
    required this.name,
    required this.email,
  });

  factory LoginResponse.fromJson(Map<String, dynamic> json) {
    return LoginResponse(
      token: json['token'] as String,
      memberId: json['memberId'] as int,
      name: json['name'] as String,
      email: (json['email'] as String?) ?? '',
    );
  }
}
