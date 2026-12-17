// A group the member belongs to (GroupResponse)
class Group {
  final int id;
  final String name;
  final String joinCode; // others type this to join
  final int memberCount;

  const Group({
    required this.id,
    required this.name,
    required this.joinCode,
    required this.memberCount,
  });

  factory Group.fromJson(Map<String, dynamic> json) {
    return Group(
      id: json['id'] as int,
      name: json['name'] as String,
      joinCode: (json['joinCode'] as String?) ?? '',
      memberCount: (json['memberCount'] as num).toInt(),
    );
  }
}
