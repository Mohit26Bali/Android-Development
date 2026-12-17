import 'dart:convert';

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:http/http.dart' as http;

// An error whose message is safe to show to the user
class ApiException implements Exception {
  final String message;

  ApiException(this.message);

  @override
  String toString() => message;
}

// Sends HTTP requests to the backend
class ApiClient {
  // A browser uses localhost; the Android emulator reaches this computer
  // through 10.0.2.2. For a real phone on USB, run with
  // --dart-define=API_URL=http://localhost:8085/api
  static const String baseUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: kIsWeb
        ? 'http://localhost:8085/api'
        : 'http://10.0.2.2:8085/api',
  );

  static const Duration _timeout = Duration(seconds: 15);

  // Set after login, cleared on logout
  String? token;

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (token != null) 'Authorization': 'Bearer $token',
      };

  Future<dynamic> get(String path) {
    return _send(() => http.get(Uri.parse('$baseUrl$path'), headers: _headers));
  }

  Future<dynamic> post(String path, Map<String, dynamic> body) {
    return _send(() => http.post(
          Uri.parse('$baseUrl$path'),
          headers: _headers,
          body: jsonEncode(body),
        ));
  }

  Future<dynamic> put(String path, Map<String, dynamic> body) {
    return _send(() => http.put(
          Uri.parse('$baseUrl$path'),
          headers: _headers,
          body: jsonEncode(body),
        ));
  }

  Future<dynamic> delete(String path) {
    return _send(
        () => http.delete(Uri.parse('$baseUrl$path'), headers: _headers));
  }

  // Shared by all three: send, check the status, decode the JSON
  Future<dynamic> _send(Future<http.Response> Function() request) async {
    final http.Response response;
    try {
      response = await request().timeout(_timeout);
    } catch (_) {
      throw ApiException('Cannot reach the server. Is the backend running?');
    }

    if (response.statusCode >= 200 && response.statusCode < 300) {
      // A delete answers with no body
      if (response.body.isEmpty) return null;
      return jsonDecode(utf8.decode(response.bodyBytes));
    }

    throw ApiException(_errorMessage(response));
  }

  // The backend sends {"error": "..."}
  String _errorMessage(http.Response response) { // it is made private because it is only used inside this class and not meant to be called from outside.
    try {
      final body = jsonDecode(response.body);
      if (body is Map && body['error'] is String) {
        return body['error'] as String;
      }
    } catch (_) {
      // the body was not JSON
    }
    if (response.statusCode == 401) return 'Please log in again.';
    return 'Something went wrong (${response.statusCode}).';
  }
}
