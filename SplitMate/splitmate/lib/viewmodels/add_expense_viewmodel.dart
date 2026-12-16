import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/expense.dart';
import '../models/member.dart';
import '../services/expense_service.dart';

// The choices made on the "Add expense" form
class AddExpenseViewModel extends ChangeNotifier {
  final ExpenseService _service;

  AddExpenseViewModel(this._service);

  int? paidByMemberId;
  DateTime date = DateTime.now();
  final Set<int> participantIds = {};
  bool saving = false;
  String? error;

  // Call when the form opens: you are the payer, everyone takes part
  void start(List<Member> members, int currentMemberId) {
    paidByMemberId = currentMemberId;
    date = DateTime.now();
    participantIds
      ..clear() // clear the set of participant IDs
      ..addAll(members.map((member) => member.id)); // add all member IDs to the set
    saving = false;
    error = null;
    notifyListeners();
  }

  void setPayer(int id) {
    paidByMemberId = id;
    notifyListeners();
  }

  void setDate(DateTime value) {
    date = value;
    notifyListeners();
  }

  void toggleParticipant(int id) {
    // remove() returns false if the id was not there, so then add it
    if (!participantIds.remove(id)) {
      participantIds.add(id);
    }
    notifyListeners();
  }

  // Checks for the text fields: null means the value is fine
  String? checkDescription(String? text) {
    final value = text?.trim() ?? '';
    if (value.isEmpty) return 'Enter a description';
    if (value.length > 255) return 'Description is too long';
    return null;
  }

  String? checkAmount(String? text) {
    final value = text?.trim() ?? '';
    // digits, with at most two decimal places
    if (!RegExp(r'^\d{1,8}(\.\d{1,2})?$').hasMatch(value)) {
      return 'Enter an amount such as 250 or 99.50';
    }
    if (double.parse(value) <= 0) return 'Amount must be greater than zero';
    return null;
  }

  // Returns the expense as the backend saved it, or null if it failed
  Future<Expense?> save(String description, String amount) async {
    if (participantIds.length < 2) {
      error = 'Choose at least two participants';
      notifyListeners();
      return null;
    }

    saving = true;
    error = null;
    notifyListeners();

    try {
      return await _service.addExpense(
        description: description,
        amount: double.parse(amount.trim()),
        paidByMemberId: paidByMemberId!,
        expenseDate: date,
        participantIds: participantIds.toList(),
      );
    } on ApiException catch (e) {
      error = e.message;
      return null;
    } finally {
      saving = false;
      notifyListeners();
    }
  }
}
