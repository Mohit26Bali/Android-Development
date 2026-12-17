import 'package:flutter/foundation.dart' show ChangeNotifier; // only what is used: Flutter has its own `Category`

import '../data/api_client.dart';
import '../models/category.dart';
import '../models/expense.dart';
import '../models/member.dart';
import '../models/split_type.dart';
import '../services/expense_service.dart';
import '../utils/category_icon.dart';
import '../utils/format.dart';

// The choices made on the "Add expense" form
class AddExpenseViewModel extends ChangeNotifier {
  final ExpenseService _service;

  AddExpenseViewModel(this._service);

  int? paidByMemberId;
  DateTime date = DateTime.now();
  final Set<int> participantIds = {};
  Category category = Category.other;
  bool categoryChosen = false; // false: still the suggestion from the description
  SplitType splitType = SplitType.equal;
  final Map<int, String> values = {}; // what was typed for each person
  bool saving = false;
  String? error;
  Expense? editing; // set when changing an expense that already exists

  bool get isEditing => editing != null;

  // Call when the form opens: you are the payer, everyone takes part
  // Call when the form opens: you are the payer, everyone takes part.
  // To change an expense, pass it in and the form starts with its details.
  void start(List<Member> members, int currentMemberId, {Expense? editing}) {
    this.editing = editing;
    paidByMemberId = currentMemberId;
    date = DateTime.now();
    participantIds
      ..clear() // clear the set of participant IDs
      ..addAll(members.map((member) => member.id)); // add all member IDs to the set
    category = Category.other;
    categoryChosen = false;
    splitType = SplitType.equal;
    values.clear();
    if (editing != null) {
      _fill(editing);
    }
    saving = false;
    error = null;
    // no notifyListeners(): this runs while the screen is being created, and
    // the first draw comes straight after
  }

  // Fills the form with an existing expense, so it can be changed
  void _fill(Expense expense) {
    paidByMemberId = expense.paidByMemberId;
    date = expense.expenseDate;
    participantIds
      ..clear()
      ..addAll(expense.shares.map((share) => share.memberId));
    splitType = expense.splitType;
    category = expense.category;
    categoryChosen = true; // what was saved is not guessed again

    // a number is shown without ".0", such as 60 and not 60.0
    String plain(double value) => value == value.roundToDouble()
        ? value.toInt().toString()
        : double.parse(value.toStringAsFixed(2)).toString();

    // An old Percent or Shares expense is opened as exact amounts, the only
    // way besides Equal that the form offers; its amounts stay the same.
    if (expense.splitType != SplitType.equal) {
      splitType = SplitType.exact;
      for (final share in expense.shares) {
        values[share.memberId] = plain(share.shareAmount);
      }
    }
  }

  // While nothing has been chosen, the category follows the description
  void suggestCategory(String description) {
    if (categoryChosen) return;

    final guess = guessCategory(description);
    if (guess != category) {
      category = guess;
      notifyListeners();
    }
  }

  // Choosing one yourself stops the suggestions
  void setCategory(Category value) {
    category = value;
    categoryChosen = true;
    notifyListeners();
  }

  // Changing how it is divided starts the numbers again
  void setSplitType(SplitType type) {
    splitType = type;
    values.clear();
    error = null;
    notifyListeners();
  }

  void setValue(int memberId, String text) {
    values[memberId] = text;
    error = null;
    notifyListeners(); // the preview follows what is typed
  }

  // The number typed for a person, or null if empty or not a number
  double? valueOf(int memberId) =>
      double.tryParse((values[memberId] ?? '').trim());

  // The sum of the numbers typed so far
  double get valuesTotal => participantIds
      .map((id) => valueOf(id) ?? 0)
      .fold(0.0, (sum, value) => sum + value);

  void setPayer(int id) {
    error = null;
    paidByMemberId = id;
    notifyListeners();
  }

  void setDate(DateTime value) {
    date = value;
    notifyListeners();
  }

  void toggleParticipant(int id) {
    error = null; // an old message no longer applies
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

  // What is wrong with the split, or null if it is fine. The backend checks
  // again; this only gives an early, friendly message.
  String? splitProblem(double total) {
    if (participantIds.length < 2) return 'Choose at least two participants';
    if (splitType == SplitType.equal) return null;

    for (final id in participantIds) {
      final value = valueOf(id);
      if (value == null || value <= 0) {
        return 'Enter a number above zero for every person';
      }
    }
    // compare in hundredths, to avoid errors from decimal fractions
    final entered = (valuesTotal * 100).round();

    if (splitType == SplitType.exact && entered != (total * 100).round()) {
      return 'The amounts add up to ${money(valuesTotal)}, not ${money(total)}';
    }

    return null;
  }

  // Returns the expense as the backend saved it, or null if it failed
  Future<Expense?> save(String description, String amount) async {
    final total = double.parse(amount.trim());
    final problem = splitProblem(total);
    if (problem != null) {
      error = problem;
      notifyListeners();
      return null;
    }

    saving = true;
    error = null;
    notifyListeners();

    // an equal split needs no numbers; the others send what was typed
    final numbers = {
      for (final id in participantIds)
        id: splitType == SplitType.equal ? 1.0 : (valueOf(id) ?? 0),
    };

    try {
      final current = editing;
      if (current != null) {
        return await _service.updateExpense(
          id: current.id,
          description: description,
          amount: total,
          paidByMemberId: paidByMemberId!,
          expenseDate: date,
          category: category,
          splitType: splitType,
          values: numbers,
        );
      }
      return await _service.addExpense(
        description: description,
        amount: total,
        paidByMemberId: paidByMemberId!,
        expenseDate: date,
        category: category,
        splitType: splitType,
        values: numbers,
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
