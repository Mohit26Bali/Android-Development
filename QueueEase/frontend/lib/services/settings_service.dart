import '../data/api_client.dart';
import '../data/local_storage.dart';

/// The server address the phone talks to. A physical phone must use the PC's Wi-Fi IP, which changes between networks,
/// so the address is editable in the app and remembered.
class SettingsService {
  final ApiClient _api;
  final LocalStorage _storage;
  SettingsService(this._api, this._storage);

  /// Applies the saved address (if any) at startup.
  void load() {
    final saved = _storage.baseUrl;
    if (saved != null && saved.isNotEmpty) _api.baseUrl = saved;
  }

  String get baseUrl => _api.baseUrl;

  Future<void> setBaseUrl(String url) async {
    final clean = url.trim().replaceAll(RegExp(r'/+$'), '');
    _api.baseUrl = clean;
    await _storage.saveBaseUrl(clean);
  }
}
