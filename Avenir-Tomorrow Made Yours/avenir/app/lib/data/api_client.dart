import 'dart:convert';

import 'package:http/http.dart' as http;

import 'token_storage.dart';

/// An error whose message can be shown to the user.
class ApiException implements Exception {
  final int statusCode; // 0 means the server never answered
  final String message;

  const ApiException(this.statusCode, this.message);

  @override
  String toString() => message;
}

/// Sends HTTP requests. It knows nothing about accounts or transfers:
/// only the server address, the token and how to read errors.
class ApiClient {
  // 10.0.2.2 is how the Android emulator reaches this computer. On a real
  // phone, run with --dart-define=API_URL=http://localhost:9090/api
  static const baseUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: 'http://10.0.2.2:9090/api',
  );
  static const _timeout = Duration(seconds: 15);

  final TokenStorage _tokenStorage = TokenStorage();

  Future<dynamic> get(String path) async {
    final headers = await _headers(withToken: true);
    return _send(() => http.get(Uri.parse('$baseUrl$path'), headers: headers));
  }

  /// [withToken] is false only for login, which has no token yet.
  Future<dynamic> post(
    String path,
    Map<String, dynamic> body, {
    bool withToken = true,
  }) async {
    final headers = await _headers(withToken: withToken);
    return _send(
      () => http.post(
        Uri.parse('$baseUrl$path'),
        headers: headers,
        body: jsonEncode(body),
      ),
    );
  }

  Future<dynamic> delete(String path) async {
    final headers = await _headers(withToken: true);
    return _send(
      () => http.delete(Uri.parse('$baseUrl$path'), headers: headers),
    );
  }

  Future<dynamic> put(String path, Map<String, dynamic> body) async {
    final headers = await _headers(withToken: true);
    return _send(
      () => http.put(
        Uri.parse('$baseUrl$path'),
        headers: headers,
        body: jsonEncode(body),
      ),
    );
  }

  // Adds "Authorization: Bearer <token>" when there is a token
  Future<Map<String, String>> _headers({required bool withToken}) async {
    final token = withToken ? await _tokenStorage.read() : null;
    return {
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
  }

  // Runs a request and turns every failure into an ApiException
  Future<dynamic> _send(Future<http.Response> Function() request) async {
    final http.Response response;
    try {
      response = await request().timeout(_timeout);
    } catch (_) {
      throw const ApiException(0, 'Cannot reach the bank server.');
    }

    if (response.statusCode >= 200 && response.statusCode < 300) {
      // A 204 answer (e.g. after a delete) has no body
      return response.body.isEmpty ? null : jsonDecode(response.body);
    }

    // The backend sends errors as {"error": "message"}
    var message = 'Something went wrong. Please try again.';
    try {
      message = jsonDecode(response.body)['error'] as String;
    } catch (_) {}
    throw ApiException(response.statusCode, message);
  }
}
