import '../models/balance.dart';
import '../models/expense.dart';
import '../models/member.dart';
import '../repositories/expense_repository.dart';
import '../repositories/member_repository.dart';
import 'auth_service.dart';

// Everything about the logged-in member's group
class ExpenseService {
  final ExpenseRepository _expenses;
  final MemberRepository _members;
  final AuthService _auth;

  ExpenseService(this._expenses, this._members, this._auth);

  // The group of whoever is logged in
  int get _groupId {
    final user = _auth.user;
    if (user == null) {
      throw StateError('Nobody is logged in');
    }
    return user.groupId;
  }

  Future<String> getGroupName() => _members.getGroupName(_groupId);

  Future<List<Member>> getMembers() => _members.getMembers(_groupId);

  Future<List<Expense>> getExpenses() => _expenses.getExpenses(_groupId);

  Future<List<Balance>> getBalances() => _expenses.getBalances(_groupId);

  Future<Expense> addExpense({
    required String description,
    required double amount,
    required int paidByMemberId,
    required DateTime expenseDate,
    required List<int> participantIds,
  }) {
    return _expenses.createExpense(
      groupId: _groupId,
      description: description.trim(),
      amount: amount,
      paidByMemberId: paidByMemberId,
      expenseDate: expenseDate,
      participantIds: participantIds,
    );
  }

  Future<void> settle() => _expenses.settle(_groupId);

  Future<void> deleteExpense(int id) => _expenses.deleteExpense(id);

  // Real purchases only: paying someone back is not spending
  List<Expense> purchasesOf(List<Expense> expenses) {
    return expenses.where((expense) => !expense.settlement).toList();
  }

  // Total spent, for the dashboard
  double totalOf(List<Expense> expenses) {
    return purchasesOf(expenses).fold(0.0, (sum, expense) => sum + expense.amount);
  }
}
