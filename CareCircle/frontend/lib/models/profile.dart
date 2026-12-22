/// A household member as shown on the picker and on tasks (no stats). This is also the signed-in user.
class Profile {
  final int id;
  final String name, roleLabel, avatarEmoji, color;
  final bool adult;
  const Profile({required this.id, required this.name, required this.roleLabel, required this.adult, required this.avatarEmoji, required this.color});

  factory Profile.fromJson(Map<String, dynamic> j) =>
      Profile(id: j['id'], name: j['name'], roleLabel: j['roleLabel'], adult: j['adult'] ?? false, avatarEmoji: j['avatarEmoji'], color: j['color']);

  Map<String, dynamic> toJson() => {'id': id, 'name': name, 'roleLabel': roleLabel, 'adult': adult, 'avatarEmoji': avatarEmoji, 'color': color};

  String get firstName => name.trim().split(RegExp(r'\s+')).first;
}
