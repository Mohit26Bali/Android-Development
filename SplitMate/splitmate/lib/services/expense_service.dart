import '../models/analytics.dart';
import '../models/category.dart';
import '../models/debt.dart';
import '../models/balance.dart';
import '../models/expense.dart';
import '../models/member.dart';
import '../models/split_type.dart';
import '../repositories/analytics_repository.dart';
import '../repositories/expense_repository.dart';
import '../repositories/member_repository.dart';
import 'group_service.dart';

// Everything about the group that is open
class ExpenseService {
  final ExpenseRepository _expenses;
  final MemberRepository _members;
  final AnalyticsRepository _analytics;
  final GroupService _groups;

  ExpenseService(this._expenses, this._members, this._analytics, this._groups);

  // The group that is open
  int get _groupId {
    final group = _groups.selected;
    if (group == null) {
      throw StateError('No group is open');
    }
    return group.id;
  }

  Future<String> getGroupName() => _members.getGroupName(_groupId);

  Future<List<Member>> getMembers() => _members.getMembers(_groupId);

  Future<Member> addMember(String email) =>
      _members.addMember(_groupId, email.trim());

  Future<List<Expense>> getExpenses() => _expenses.getExpenses(_groupId);

  Future<List<Balance>> getBalances() => _expenses.getBalances(_groupId);

  Future<List<Debt>> getDebts() => _expenses.getDebts(_groupId);

  Future<Analytics> getAnalytics() => _analytics.getAnalytics(_groupId);

  Future<Expense> addExpense({
    required String description,
    required double amount,
    required int paidByMemberId,
    required DateTime expenseDate,
    required Category category,
    required SplitType splitType,
    required Map<int, double> values,
  }) {
    return _expenses.createExpense(
      groupId: _groupId,
      description: description.trim(),
      amount: amount,
      paidByMemberId: paidByMemberId,
      expenseDate: expenseDate,
      category: category,
      splitType: splitType,
      values: values,
    );
  }

  Future<Expense> updateExpense({
    required int id,
    required String description,
    required double amount,
    required int paidByMemberId,
    required DateTime expenseDate,
    required Category category,
    required SplitType splitType,
    required Map<int, double> values,
  }) {
    return _expenses.updateExpense(
      id: id,
      description: description.trim(),
      amount: amount,
      paidByMemberId: paidByMemberId,
      expenseDate: expenseDate,
      category: category,
      splitType: splitType,
      values: values,
    );
  }

  // Pay part of what you owe, or all of it when no amount is given
  Future<void> settle({double? amount}) =>
      _expenses.settle(_groupId, amount: amount);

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
