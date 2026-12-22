import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/pantry_item.dart';
import '../services/pantry_service.dart';
import 'pantry_viewmodel.dart';

/// The Expiring screen: items expiring within 3, 7 or 14 days, fetched from the backend's /pantry/expiring?days=N.
/// It listens to the pantry view model, so consuming or editing an item elsewhere refreshes this list too.
class ExpiringViewModel extends ChangeNotifier {
  final PantryService _service;
  final PantryViewModel _pantry;
  int _seenVersion = -1;

  ExpiringViewModel(this._service, this._pantry) {
    _pantry.addListener(_onPantryChanged);
  }

  @override
  void dispose() {
    _pantry.removeListener(_onPantryChanged);
    super.dispose();
  }

  int days = 7;
  List<PantryItem> items = [];
  bool loading = true;
  ApiException? error;

  ExpiryGroups get groups => _service.groupByExpiry(items);

  void _onPantryChanged() {
    if (_pantry.version != _seenVersion) {
      _seenVersion = _pantry.version;
      load(silent: items.isNotEmpty);
    }
  }

  Future<void> setDays(int d) async {
    days = d;
    await load();
  }

  Future<void> load({bool silent = false}) async {
    if (!silent) {
      loading = true;
      notifyListeners();
    }
    try {
      items = await _service.expiring(days);
      error = null;
    } on ApiException catch (e) {
      error = e;
    }
    loading = false;
    notifyListeners();
  }
}
