import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/repair_request.dart';
import '../services/request_service.dart';
import '../utils/dates.dart';
import 'requests_viewmodel.dart';

/// The 4-step "report a problem" wizard: which step we are on, the choices that are not typed text (category, room, priority, visit
/// date) and the step rules. The screen passes the typed text (title, description, other room) when moving on or submitting.
/// If the backend rejects a field, [submit] reports which step owns it so the wizard can jump back.
class CreateRequestViewModel extends ChangeNotifier {
  final RequestService _service;
  final RequestsViewModel _requests;
  CreateRequestViewModel(this._service, this._requests);

  int step = 0;
  String? category;
  String? room;
  String priority = 'MEDIUM';
  DateTime? visitDate;
  bool submitting = false;
  String? stepError;
  Map<String, String> serverErrors = {};
  RepairRequest? created; // set after a successful submit: the screen shows its success view

  String location(String otherRoom) => room == 'Other' ? otherRoom.trim() : (room ?? '');

  void setCategory(String c) { category = c; stepError = null; notifyListeners(); }
  void setRoom(String r) { room = r; stepError = null; notifyListeners(); }
  void setPriority(String p) { priority = p; stepError = null; notifyListeners(); }
  void setVisitDate(DateTime? d) { visitDate = d; notifyListeners(); }
  void clearStepError() { if (stepError != null) { stepError = null; notifyListeners(); } }

  /// Shortcut chips: "tomorrow" (1) and "in 3 days" (3).
  void quickVisit(int days) => setVisitDate(DateTime.now().add(Duration(days: days)));

  bool isVisitQuick(int days) => visitDate != null && dateOnly(visitDate!) == dateOnly(DateTime.now().add(Duration(days: days)));

  void goTo(int s) {
    step = s;
    stepError = null;
    notifyListeners();
  }

  /// Validates the current step and moves forward. Returns false (with [stepError] set) when the step is incomplete.
  bool next({required String title, required String description, required String otherRoom}) {
    final err = _service.checkStep(step, category: category, title: title, description: description, location: location(otherRoom));
    if (err != null) {
      stepError = err;
      notifyListeners();
      return false;
    }
    goTo(step + 1);
    return true;
  }

  /// Sends the request. On success [created] is set. On a backend field error the wizard jumps to the step that owns the field.
  /// Returns a message for a snackbar when the problem is not a field error (network...), otherwise null.
  Future<String?> submit({required String title, required String description, required String otherRoom}) async {
    submitting = true;
    serverErrors = {};
    stepError = null;
    notifyListeners();
    try {
      created = await _requests.create(
        title: title, description: description, category: category!, location: location(otherRoom), priority: priority, preferredVisitDate: visitDate);
      submitting = false;
      notifyListeners();
      return null;
    } on ApiException catch (e) {
      submitting = false;
      serverErrors = e.fieldErrors;
      if (e.fieldErrors.isNotEmpty) {
        step = _service.stepForField(e.fieldErrors.keys.first);
        stepError = e.fieldErrors.values.first;
        notifyListeners();
        return null;
      }
      notifyListeners();
      return e.message;
    }
  }
}
