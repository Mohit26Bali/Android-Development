import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/analytics.dart';
import '../models/balance.dart';
import '../models/debt.dart';
import '../models/expense.dart';
import '../models/member.dart';
import '../services/expense_service.dart';

// The group's data, shared by the dashboard and the list screens
class DashboardViewModel extends ChangeNotifier {
  final ExpenseService _service;

  DashboardViewModel(this._service);

  String groupName = '';
  List<Member> members = [];
  List<Expense> expenses = [];
  List<Balance> balances = [];
  List<Debt> debts = []; // who should pay whom
  Analytics? analytics;
  bool loading = false;
  bool paying = false;
  String? error;

  double get total => _service.totalOf(expenses);

  int get purchaseCount => _service.purchasesOf(expenses).length;

  // The list is newest first, so these are the latest three
  List<Expense> get recentExpenses => expenses.take(3).toList();

  // Clears the previous group's data, before the first screen is drawn.
  // It does not notify: it runs while the screen is being created.
  void prepare() {
    groupName = '';
    members = [];
    expenses = [];
    balances = [];
    debts = [];
    analytics = null;
    error = null;
    loading = true;
  }

  // showSpinner: false refreshes quietly, so the balance card stays on screen
  // and can animate from the old value to the new one
  Future<void> load({bool showSpinner = true}) async {
    loading = showSpinner;
    error = null;
    notifyListeners();

    try {
      groupName = await _service.getGroupName();
      members = await _service.getMembers();
      expenses = await _service.getExpenses();
      balances = await _service.getBalances();
      debts = await _service.getDebts();
      analytics = await _service.getAnalytics();
    } on ApiException catch (e) {
      error = e.message;
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  // Adds someone to the group by email. Returns null if it worked, otherwise
  // the message to show.
  Future<String?> addMember(String email) async {
    try {
      await _service.addMember(email);
    } on ApiException catch (e) {
      return e.message;
    }
    await load(showSpinner: false); // the new member appears in the list
    return null;
  }

  // Returns null if it worked, otherwise the message to show
  Future<String?> pay({double? amount}) async {
    paying = true;
    notifyListeners();

    String? problem;
    try {
      await _service.settle(amount: amount);
    } on ApiException catch (e) {
      problem = e.message;
    }
    paying = false;
    await load(showSpinner: false); // the balance animates to its new value
    return problem;
  }

  // Returns null if it was removed, otherwise the reason
  Future<String?> delete(int id) async {
    try {
      await _service.deleteExpense(id);
    } on ApiException catch (e) {
      return e.message;
    }
    await load(); // totals and balances have changed
    return null;
  }
}
