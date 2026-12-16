import '../data/api_client.dart';
import '../models/balance.dart';
import '../models/expense.dart';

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
    required List<int> participantIds,
  }) async {
    final json = await _api.post('/groups/$groupId/expenses', {
      'description': description,
      'amount': amount,
      'paidByMemberId': paidByMemberId,
      // The backend wants only the date: 2026-12-16
      'expenseDate': expenseDate.toIso8601String().substring(0, 10),
      'participantIds': participantIds,
    });

    return Expense.fromJson(json as Map<String, dynamic>);
  }

  // Records that the logged-in member has paid what they owe
  Future<void> settle(int groupId) async {
    await _api.post('/groups/$groupId/settle', {});
  }

  Future<void> deleteExpense(int id) async {
    await _api.delete('/expenses/$id');
  }
}
