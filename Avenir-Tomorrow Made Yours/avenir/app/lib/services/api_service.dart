import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models/account.dart';
import '../models/bank_transaction.dart';
import '../models/customer.dart';
import '../models/transfer_result.dart';
import 'token_storage.dart';

/// An error whose message can be shown to the user.
class ApiException implements Exception {
  final int statusCode;
  final String message;

  const ApiException(this.statusCode, this.message);

  @override
  String toString() => message;
}

/// The only class that talks to the backend.
class ApiService {
  // 10.0.2.2 is how the Android emulator reaches this computer
  static const baseUrl = 'http://10.0.2.2:9090/api';
  static const _timeout = Duration(seconds: 15);

  final TokenStorage _tokenStorage = TokenStorage();

  /// POST /auth/login. Returns the token.
  Future<String> login(String email, String password) async {
    final body = await _send(
      () => http.post(
        Uri.parse('$baseUrl/auth/login'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'email': email, 'password': password}),
      ),
    );
    return (body as Map<String, dynamic>)['token'] as String;
  }

  /// GET /accounts: the logged-in customer's accounts.
  Future<List<Account>> fetchAccounts() =>
      _getList('/accounts', Account.fromJson);

  /// GET /accounts/{id}/transactions: the history of one account.
  Future<List<BankTransaction>> fetchHistory(int accountId) =>
      _getList('/accounts/$accountId/transactions', BankTransaction.fromJson);

  // ---- Admin only ----

  Future<List<Customer>> fetchCustomers() =>
      _getList('/admin/customers', Customer.fromJson);

  Future<List<Account>> fetchAllAccounts() =>
      _getList('/admin/accounts', Account.fromJson);

  Future<List<BankTransaction>> fetchAllTransactions() =>
      _getList('/admin/transactions', BankTransaction.fromJson);

  // GET a JSON list and turn each item into a Dart object
  Future<List<T>> _getList<T>(
    String path,
    T Function(Map<String, dynamic>) fromJson,
  ) async {
    final headers = await _authHeaders();
    final body = await _send(
      () => http.get(Uri.parse('$baseUrl$path'), headers: headers),
    );
    return (body as List<dynamic>)
        .map((item) => fromJson(item as Map<String, dynamic>))
        .toList();
  }

  /// POST /transfers: moves money. The server checks every rule again.
  Future<TransferResult> transfer({
    required int fromAccountId,
    required String toAccountNumber,
    required String amount,
    required String description,
  }) async {
    final headers = await _authHeaders();
    final body = await _send(
      () => http.post(
        Uri.parse('$baseUrl/transfers'),
        headers: headers,
        body: jsonEncode({
          'fromAccountId': fromAccountId,
          'toAccountNumber': toAccountNumber,
          // sent as typed, so no rounding happens on the phone
          'amount': amount,
          'description': description,
        }),
      ),
    );
    return TransferResult.fromJson(body as Map<String, dynamic>);
  }

  // Adds "Authorization: Bearer <token>" to a request
  Future<Map<String, String>> _authHeaders() async {
    final token = await _tokenStorage.read();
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
      return jsonDecode(response.body);
    }

    // The backend sends errors as {"error": "message"}
    var message = 'Something went wrong. Please try again.';
    try {
      message = jsonDecode(response.body)['error'] as String;
    } catch (_) {}
    throw ApiException(response.statusCode, message);
  }
}
