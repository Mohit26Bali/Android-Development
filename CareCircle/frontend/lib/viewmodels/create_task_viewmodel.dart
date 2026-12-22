import 'package:flutter/foundation.dart';
import '../utils/dates.dart';
import '../data/api_client.dart';
import '../models/profile.dart';
import 'form_outcome.dart';
import 'tasks_viewmodel.dart';

/// The "New task" form's choices (everything that is not typed text) and its rules. Kids may only pick themselves as the assignee;
/// the backend enforces this too (403). The screen passes the typed title and notes to [submit].
class CreateTaskViewModel extends ChangeNotifier {
  final TasksViewModel _tasks;
  final Profile me;

  /// [initialAssignee]: whoever is selected in the member strip, if this user may assign to them; otherwise yourself.
  CreateTaskViewModel(this._tasks, this.me, {int? viewing}) {
    assigneeId = (me.adult && viewing != null) ? viewing : me.id;
  }

  String? category;
  int? assigneeId;
  DateTime due = dateOnly(DateTime.now());
  String dueChip = 'Today';
  String priority = 'MEDIUM';
  String recurrence = 'NONE';
  bool rotate = false;
  bool busy = false;
  String? categoryError, assigneeError;

  bool canPick(int memberId) => me.adult || memberId == me.id;

  /// Shown when a kid taps someone else's avatar (the backend refuses it too, with a 403).
  static const kidsBlockedMessage = 'Kids can only add tasks for themselves. Ask a grown-up to assign tasks to others';

  /// The due-date shortcuts: today, tomorrow and the coming Saturday (today if it already is Saturday).
  List<(String, DateTime)> get quickDueOptions {
    final today = dateOnly(DateTime.now());
    return [
      ('Today', today),
      ('Tomorrow', today.add(const Duration(days: 1))),
      ('This weekend', today.add(Duration(days: (DateTime.saturday - today.weekday) % 7))),
    ];
  }

  /// Past dates are allowed on purpose (overdue tasks must be demonstrable); the form warns about them.
  bool get dueIsPast => due.isBefore(dateOnly(DateTime.now()));

  void setCategory(String c) { category = c; categoryError = null; notifyListeners(); }
  void setAssignee(int id) { assigneeId = id; assigneeError = null; notifyListeners(); }
  void quickDue(String label, DateTime d) { dueChip = label; due = dateOnly(d); notifyListeners(); }
  void pickedDate(DateTime d) { due = dateOnly(d); dueChip = 'Pick'; notifyListeners(); }
  void setPriority(String p) { priority = p; notifyListeners(); }
  void setRecurrence(String r) { recurrence = r; if (r == 'NONE') rotate = false; notifyListeners(); }
  void setRotate(bool v) { rotate = v; notifyListeners(); }

  /// Checks the two choices the form cannot validate itself. True when both are fine.
  bool validateChoices() {
    categoryError = category == null ? 'Pick what kind of task it is' : null;
    assigneeError = assigneeId == null ? 'Choose who should do it' : null;
    notifyListeners();
    return categoryError == null && assigneeError == null;
  }

  /// Sends the task. [FormOutcome.errors] are the backend's field errors; [FormOutcome.message] a general problem (e.g. 403).
  Future<FormOutcome> submit({required String title, required String notes}) async {
    busy = true;
    notifyListeners();
    try {
      await _tasks.create(
        title: title, description: notes, category: category!, assigneeId: assigneeId!,
        dueDate: due, priority: priority, recurrence: recurrence, rotate: rotate && recurrence != 'NONE');
      busy = false;
      notifyListeners();
      return const FormOutcome.success();
    } on ApiException catch (e) {
      busy = false;
      notifyListeners();
      return e.fieldErrors.isNotEmpty ? FormOutcome(errors: e.fieldErrors) : FormOutcome(message: e.message);
    }
  }
}
