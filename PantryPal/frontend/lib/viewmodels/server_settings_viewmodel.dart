import 'package:flutter/foundation.dart';
import '../services/settings_service.dart';

/// State behind the "Server address" dialog.
class ServerSettingsViewModel extends ChangeNotifier {
  final SettingsService _service;
  ServerSettingsViewModel(this._service);

  String get baseUrl => _service.baseUrl;

  Future<void> save(String url) async {
    await _service.setBaseUrl(url);
    notifyListeners();
  }
}
