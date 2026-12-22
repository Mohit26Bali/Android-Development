import '../models/member.dart';
import '../repositories/household_repository.dart';

/// Household logic: the member list, the leaderboard order and adding members.
class HouseholdService {
  final HouseholdRepository _repo;
  HouseholdService(this._repo);

  Future<List<Member>> members() => _repo.members();

  /// Leaderboard order: by this week's rank, ties broken by id so the order is stable.
  List<Member> ranked(List<Member> members) => [...members]..sort((a, b) => a.rank != b.rank ? a.rank.compareTo(b.rank) : a.id.compareTo(b.id));

  /// The biggest weekly score, used to scale the podium bars (never below 1).
  int maxPoints(List<Member> members) => members.isEmpty ? 1 : members.map((m) => m.pointsThisWeek).reduce((a, b) => a > b ? a : b).clamp(1, 1 << 30);

  Future<void> addMember({required String name, required String roleLabel, required bool adult, required String avatarEmoji, required String color, required String pin}) =>
      _repo.addMember(name: name.trim(), roleLabel: roleLabel.trim(), adult: adult, avatarEmoji: avatarEmoji, color: color, pin: pin);
}
