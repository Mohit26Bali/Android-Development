enum UserRole { resident, technician }

/// The signed-in person. `role` is the role the CURRENT token acts as; `roles` are all the roles the account may switch to.
class AuthUser {
  final int id;
  final String name, email, flat;
  final UserRole role;
  final List<UserRole> roles;
  const AuthUser({required this.id, required this.name, required this.email, required this.flat, required this.role, required this.roles});

  static UserRole _role(String s) => s == 'TECHNICIAN' ? UserRole.technician : UserRole.resident;
  static String roleName(UserRole r) => r == UserRole.technician ? 'TECHNICIAN' : 'RESIDENT';

  factory AuthUser.fromJson(Map<String, dynamic> j) => AuthUser(
        id: j['id'], name: j['name'], email: j['email'], flat: j['flat'], role: _role(j['role']),
        roles: (j['roles'] as List).map((e) => _role('$e')).toList(),
      );

  Map<String, dynamic> toJson() => {'id': id, 'name': name, 'email': email, 'flat': flat, 'role': roleName(role), 'roles': roles.map(roleName).toList()};

  bool get isTechnician => role == UserRole.technician;
  bool get canSwitch => roles.length > 1;
  String get firstName => name.trim().split(RegExp(r'\s+')).first;

  /// "Anaya Bhide" -> "AB" for the avatar.
  String get initials {
    final p = name.trim().split(RegExp(r'\s+')).where((x) => x.isNotEmpty).toList();
    if (p.isEmpty) return '?';
    return (p.first[0] + (p.length > 1 ? p.last[0] : '')).toUpperCase();
  }
}
