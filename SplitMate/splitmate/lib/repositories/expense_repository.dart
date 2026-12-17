import '../data/api_client.dart';
import '../models/balance.dart';
import '../models/category.dart';
import '../models/debt.dart';
import '../models/expense.dart';
import '../models/split_type.dart';

// Expenses and balances of a group
class ExpenseRepository {
  final ApiClient _api;

  ExpenseRepository(this._api);

  Future<List<Expense>> getExpenses(int groupId) async {
    final json = await _api.get('/groups/$groupId/expenses');

    return (json as List)
        .map((item) => Expense.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  // Who should pay whom: the fewest payments that settle the group
  Future<List<Debt>> getDebts(int groupId) async {
    final json = await _api.get('/groups/$groupId/debts');

    return (json as List)
        .map((item) => Debt.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  Future<List<Balance>> getBalances(int groupId) async {
    final json = await _api.get('/groups/$groupId/balances');

    return (json as List)
        .map((item) => Balance.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  Future<Expense> createExpense({
    required int groupId,
    required String description,
    required double amount,
    required int paidByMemberId,
    required DateTime expenseDate,
    required Category category,
    required SplitType splitType,
    required Map<int, double> values, // member id -> amount, percent or shares
  }) async {
    final json = await _api.post(
      '/groups/$groupId/expenses',
      _expenseBody(description, amount, paidByMemberId, expenseDate,
          category, splitType, values),
    );

    return Expense.fromJson(json as Map<String, dynamic>);
  }

  // Replaces an expense's details and split (only its payer may do this)
  Future<Expense> updateExpense({
    required int id,
    required String description,
    required double amount,
    required int paidByMemberId,
    required DateTime expenseDate,
    required Category category,
    required SplitType splitType,
    required Map<int, double> values,
  }) async {
    final json = await _api.put(
      '/expenses/$id',
      _expenseBody(description, amount, paidByMemberId, expenseDate,
          category, splitType, values),
    );

    return Expense.fromJson(json as Map<String, dynamic>);
  }

  // The JSON for adding or editing: the same shape for both
  Map<String, dynamic> _expenseBody(
    String description,
    double amount,
    int paidByMemberId,
    DateTime expenseDate,
    Category category,
    SplitType splitType,
    Map<int, double> values,
  ) {
    return {
      'description': description,
      'amount': amount,
      'paidByMemberId': paidByMemberId,
      // The backend wants only the date: 2026-12-16
      'expenseDate': expenseDate.toIso8601String().substring(0, 10),
      'category': category.apiName,
      'splitType': splitType.apiName,
      // An equal split needs only who takes part; the others need a number each
      if (splitType == SplitType.equal)
        'participantIds': values.keys.toList()
      else
        'splits': [
          for (final entry in values.entries)
            {'memberId': entry.key, 'value': entry.value},
        ],
    };
  }

  // Records a payment by the logged-in member: part of the debt, or all of it
  // when no amount is given. No money moves.
  Future<void> settle(int groupId, {double? amount}) async {
    await _api.post(
      '/groups/$groupId/settle',
      amount == null ? {} : {'amount': amount},
    );
  }

  Future<void> deleteExpense(int id) async {
    await _api.delete('/expenses/$id');
  }
}
