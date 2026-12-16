// What the backend sends after a successful login (LoginResponse)
class LoginResponse {
  final String token;
  final int memberId;
  final String name;
  final int groupId;

  const LoginResponse({
    required this.token,
    required this.memberId,
    required this.name,
    required this.groupId,
  });

  factory LoginResponse.fromJson(Map<String, dynamic> json) {
    return LoginResponse(
      token: json['token'] as String,
      memberId: json['memberId'] as int,
      name: json['name'] as String,
      groupId: json['groupId'] as int,
    );
  }
}
