/// A household member with this week's stats and leaderboard rank.
class Member {
  final int id, rank, streak, openTasks, completedThisWeek, pointsThisWeek, totalPoints;
  final String name, roleLabel, avatarEmoji, color;
  final bool adult;
  const Member({required this.id, required this.name, required this.roleLabel, required this.adult, required this.avatarEmoji, required this.color,
      required this.openTasks, required this.completedThisWeek, required this.pointsThisWeek, required this.totalPoints, required this.streak, required this.rank});

  factory Member.fromJson(Map<String, dynamic> j) => Member(
        id: j['id'], name: j['name'], roleLabel: j['roleLabel'], adult: j['adult'], avatarEmoji: j['avatarEmoji'], color: j['color'],
        openTasks: j['openTasks'], completedThisWeek: j['completedThisWeek'], pointsThisWeek: j['pointsThisWeek'],
        totalPoints: j['totalPoints'], streak: j['streak'], rank: j['rank'],
      );

  String get firstName => name.trim().split(RegExp(r'\s+')).first;
}
