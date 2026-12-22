import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/repair_request.dart';
import 'requests_viewmodel.dart';

/// The technician's "update status" sheet. All four statuses are selectable; the ones the state machine does not allow are shown as
/// locked, but sending one is still possible ON PURPOSE: the backend refuses it (HTTP 400) and its own message lands in [rejection],
/// demonstrating that the rule is enforced by the API and not merely hidden by the UI. The legal moves come from the request's
/// allowedNext, which the backend computes.
class StatusUpdateViewModel extends ChangeNotifier {
  final RequestsViewModel _requests;
  final RepairRequest request;

  StatusUpdateViewModel(this._requests, this.request) {
    selected = request.allowedNext.isEmpty ? null : request.allowedNext.first;
  }

  String? selected;
  bool busy = false;
  String? rejection; // the backend's message when it refuses a move

  List<String> get allowed => request.allowedNext;
  bool get selectedIsLegal => selected != null && allowed.contains(selected);
  bool isLocked(String status) => status != request.status && !allowed.contains(status);

  void select(String status) {
    selected = status;
    rejection = null;
    notifyListeners();
  }

  /// Sends the selected status. Returns true when the server accepted it; otherwise [rejection] holds the reason.
  Future<bool> apply(String note) async {
    if (selected == null) return false;
    busy = true;
    rejection = null;
    notifyListeners();
    try {
      await _requests.updateStatus(request.id, selected!, note);
      busy = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      busy = false;
      rejection = e.message;
      notifyListeners();
      return false;
    }
  }
}
