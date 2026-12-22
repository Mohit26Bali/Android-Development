/// The signed-in customer, as returned by /api/auth/login, /register and /me.
class AuthUser {
  final int id;
  final String name, mobile;
  const AuthUser({required this.id, required this.name, required this.mobile});
  factory AuthUser.fromJson(Map<String, dynamic> j) => AuthUser(id: j['id'], name: j['name'], mobile: j['mobile']);
  Map<String, dynamic> toJson() => {'id': id, 'name': name, 'mobile': mobile};

  String get firstName => name.trim().split(RegExp(r'\s+')).first;

  /// "Rohan Deshmukh" -> "RD" for the avatar.
  String get initials {
    final p = name.trim().split(RegExp(r'\s+')).where((x) => x.isNotEmpty).toList();
    if (p.isEmpty) return '?';
    return (p.first[0] + (p.length > 1 ? p.last[0] : '')).toUpperCase();
  }
}
