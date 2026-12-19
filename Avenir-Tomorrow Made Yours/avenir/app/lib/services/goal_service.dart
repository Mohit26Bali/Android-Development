import '../models/goal.dart';
import '../repositories/goal_repository.dart';

/// Goal rules on the app side. The backend checks them all again.
class GoalService {
  final GoalRepository _repository = GoalRepository();

  Future<List<Goal>> getAll() => _repository.getAll();

  Future<void> create(String name, String category, String target, DateTime? deadline) =>
      _repository.create(
        name.trim(),
        category,
        target.trim(),
        deadline == null ? null : _day(deadline),
      );

  Future<void> add(Goal goal, int accountId, String amount) =>
      _repository.add(goal.goalId, accountId, amount.trim());

  Future<void> withdraw(Goal goal, int accountId, String amount, String password) =>
      _repository.withdraw(goal.goalId, accountId, amount.trim(), password);

  Future<void> delete(Goal goal) => _repository.delete(goal.goalId);

  // 2027-03-01, the way the server reads a date
  String _day(DateTime d) =>
      '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

  /// Null when the amount is acceptable, otherwise the reason.
  String? checkAmount(String? value, {double? most}) {
    final text = value?.trim() ?? '';
    final amount = double.tryParse(text);
    if (amount == null || amount <= 0) return 'Enter an amount above zero';
    if (!RegExp(r'^\d+(\.\d{1,2})?$').hasMatch(text)) {
      return 'Use at most 2 decimal places';
    }
    if (most != null && amount > most) return 'That is more than is available';
    return null;
  }
}
