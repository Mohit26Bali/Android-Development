import 'package:flutter/foundation.dart';
import '../models/overview.dart';
import '../models/repair_request.dart';
import '../services/request_service.dart';
import 'requests_viewmodel.dart';

/// The Home dashboard: a read-model over the requests view model. It holds no data of its own and re-renders when the requests change.
class DashboardViewModel extends ChangeNotifier {
  final RequestService _service;
  final RequestsViewModel _requests;

  DashboardViewModel(this._service, this._requests) {
    _requests.addListener(notifyListeners);
  }

  @override
  void dispose() {
    _requests.removeListener(notifyListeners);
    super.dispose();
  }

  Overview? get overview => _requests.overview;
  bool get isEmpty => _requests.requests.isEmpty;

  /// Unresolved work that needs eyes first (SLA breached, then oldest), top three.
  List<RepairRequest> get attention => _service.attention(_requests.requests).take(3).toList();

  List<RepairRequest> get latest => _requests.requests.take(4).toList();

  Future<void> refresh() => _requests.load(silent: true);
}
