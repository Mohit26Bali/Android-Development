import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;

/// Any failure the UI should show. [fieldErrors] carries backend validation messages keyed by field name so forms can
/// highlight the exact input; [isNetwork] separates "can't reach the server" from "the server said no".
class ApiException implements Exception {
  final String message;
  final Map<String, String> fieldErrors;
  final bool isNetwork;
  final int? status;
  ApiException(this.message, {this.fieldErrors = const {}, this.isNetwork = false, this.status});
  @override
  String toString() => message;
}

/// The ONLY class that talks HTTP. It knows nothing about pantry items or screens: it sends a request, adds the JWT,
/// applies a timeout and turns every failure into an [ApiException]. Repositories build on top of it.
/// (The base URL and token are plain fields; saving them to the device is the job of the services layer.)
class ApiClient {
  static const defaultBaseUrl = 'http://192.168.3.13:8084'; // PC LAN IP + QueueEase port

  String baseUrl = defaultBaseUrl;
  String? token;

  /// Called when a protected request returns 401 (token expired/invalid) so the app can return to the login screen.
  void Function()? onUnauthorized;

  Future<dynamic> get(String path) => _send('GET', path);
  Future<dynamic> post(String path, [Object? body]) => _send('POST', path, body: body);
  Future<dynamic> put(String path, Object body) => _send('PUT', path, body: body);
  Future<dynamic> patch(String path, [Object? body]) => _send('PATCH', path, body: body);
  Future<dynamic> delete(String path) => _send('DELETE', path);

  Future<dynamic> _send(String method, String path, {Object? body}) async {
    final uri = Uri.parse('$baseUrl/api$path');
    try {
      final req = http.Request(method, uri)..headers['Content-Type'] = 'application/json';
      if (token != null) req.headers['Authorization'] = 'Bearer $token';
      if (body != null) req.body = jsonEncode(body);
      final res = await http.Response.fromStream(await req.send().timeout(const Duration(seconds: 8)));
      if (res.statusCode == 204 || res.body.isEmpty) return null;
      final data = jsonDecode(utf8.decode(res.bodyBytes));
      if (res.statusCode >= 400) {
        // 401 on a protected call = session expired. (On login/register it just means bad credentials.)
        if (res.statusCode == 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/register')) onUnauthorized?.call();
        final fe = (data['fieldErrors'] as Map?)?.map((k, v) => MapEntry('$k', '$v')) ?? {};
        throw ApiException(data['message'] ?? 'Request failed (${res.statusCode})', fieldErrors: fe, status: res.statusCode);
      }
      return data;
    } on ApiException {
      rethrow;
    } on TimeoutException {
      throw ApiException('Server took too long to respond', isNetwork: true);
    } on SocketException {
      throw ApiException("Can't reach the server at $baseUrl. Check Wi-Fi and the server address.", isNetwork: true);
    } on http.ClientException {
      throw ApiException("Can't reach the server at $baseUrl.", isNetwork: true);
    } on FormatException {
      throw ApiException('Unexpected response from the server', isNetwork: true);
    }
  }
}
