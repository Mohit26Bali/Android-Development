import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';

/// A thin wrapper over SharedPreferences: the only place the app writes to the device. Services use it to remember the
/// server address and the signed-in session between launches.
class LocalStorage {
  static const _urlKey = 'base_url';
  static const _tokenKey = 'auth_token';
  static const _userKey = 'auth_user';

  final SharedPreferences _prefs;
  LocalStorage._(this._prefs);

  static Future<LocalStorage> open() async => LocalStorage._(await SharedPreferences.getInstance());

  String? get baseUrl => _prefs.getString(_urlKey);
  Future<void> saveBaseUrl(String url) => _prefs.setString(_urlKey, url);

  String? get token => _prefs.getString(_tokenKey);
  Map<String, dynamic>? get userJson {
    final raw = _prefs.getString(_userKey);
    return raw == null ? null : jsonDecode(raw) as Map<String, dynamic>;
  }

  Future<void> saveSession(String token, Map<String, dynamic> userJson) async {
    await _prefs.setString(_tokenKey, token);
    await _prefs.setString(_userKey, jsonEncode(userJson));
  }

  Future<void> clearSession() async {
    await _prefs.remove(_tokenKey);
    await _prefs.remove(_userKey);
  }
}
