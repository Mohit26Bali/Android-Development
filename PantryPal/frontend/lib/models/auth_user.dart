/// The signed-in person, as returned by /api/auth/login, /register and /me.
class AuthUser {
  final int id;
  final String name, email;
  const AuthUser({required this.id, required this.name, required this.email});
  factory AuthUser.fromJson(Map<String, dynamic> j) => AuthUser(id: j['id'], name: j['name'], email: j['email']);
  Map<String, dynamic> toJson() => {'id': id, 'name': name, 'email': email};

  /// "Zoya Siddiqui" -> "ZS" for the avatar.
  String get initials {
    final parts = name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty).toList();
    if (parts.isEmpty) return '?';
    return (parts.first[0] + (parts.length > 1 ? parts.last[0] : '')).toUpperCase();
  }
}
