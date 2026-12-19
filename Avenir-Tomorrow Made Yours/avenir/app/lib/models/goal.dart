/// A savings goal, as returned by GET /api/goals.
class Goal {
  final int goalId;
  final String name;
  final String category;
  final double target;
  final double saved;
  final DateTime? deadline;
  final bool reached;

  const Goal({
    required this.goalId,
    required this.name,
    required this.category,
    required this.target,
    required this.saved,
    required this.deadline,
    required this.reached,
  });

  /// 0 to 1, for the progress bar.
  double get fraction => target == 0 ? 0 : (saved / target).clamp(0.0, 1.0);

  factory Goal.fromJson(Map<String, dynamic> json) {
    final deadline = json['deadline'] as String?;
    return Goal(
      goalId: json['goalId'] as int,
      name: json['name'] as String,
      category: json['category'] as String,
      target: (json['targetAmount'] as num).toDouble(),
      saved: (json['savedAmount'] as num).toDouble(),
      deadline: deadline == null ? null : DateTime.parse(deadline),
      reached: json['reached'] as bool,
    );
  }
}
