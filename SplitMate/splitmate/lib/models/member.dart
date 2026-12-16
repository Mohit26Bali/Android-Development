// One member of a group, as sent by the backend (MemberResponse)
class Member {
  final int id; // final means it cannot be changed after initialization so that you do not accidentally change it later.
  final String name;
  final String? email; // may be missing

  const Member({ // The constructor, with named parameters in {}
    required this.id,
    required this.name,
    this.email,
  });

  // Builds a Member from the decoded JSON
  factory Member.fromJson(Map<String, dynamic> json) { // A factory builds the object and hands it back with return:
    return Member( // So fromJson unpacks the JSON, then uses the normal constructor to make the Member.
      id: json['id'] as int,
      name: json['name'] as String,
      email: json['email'] as String?,
    );
  }
}
