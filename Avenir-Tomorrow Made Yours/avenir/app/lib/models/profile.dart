/// The customer's own details, as returned by GET /api/profile.
class Profile {
  final String name;
  final String email;
  final String phone; // empty when none was given
  final DateTime? memberSince; // null for the oldest customers

  const Profile({
    required this.name,
    required this.email,
    required this.phone,
    required this.memberSince,
  });

  factory Profile.fromJson(Map<String, dynamic> json) {
    final since = json['memberSince'] as String?;
    return Profile(
      name: json['name'] as String,
      email: json['email'] as String,
      phone: (json['phone'] as String?) ?? '',
      memberSince: since == null ? null : DateTime.parse(since),
    );
  }
}
