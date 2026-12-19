import 'dart:convert';

import 'package:avenir_app/main.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';

String _token() {
  final payload = base64Url
      .encode(
        utf8.encode(
          jsonEncode({
            'sub': 'louis@avenir.com',
            'name': 'Louis Martin',
            'role': 'CUSTOMER',
            'exp': DateTime.now().millisecondsSinceEpoch ~/ 1000 + 3600,
          }),
        ),
      )
      .replaceAll('=', '');
  return 'x.$payload.y';
}

void main() {
  testWidgets('save a payee, deposit, withdraw and filter the statement', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues({'jwt_token': _token()});
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.75;
    addTearDown(tester.view.reset);

    var balance = 1000.0;
    final payees = <Map<String, dynamic>>[];
    final historyQueries = <String>[];
    Map<String, dynamic>? lastWithdraw;

    await http.runWithClient(
      () async {
        await tester.pumpWidget(const AvenirApp());
        await tester.pumpAndSettle();
        expect(find.text('€1,000.00'), findsWidgets);

        // --- Payees: empty, then add one ---
        await tester.tap(find.text('Payees'));
        await tester.pumpAndSettle();
        expect(find.textContaining('No saved payees yet'), findsOneWidget);

        await tester.tap(find.text('Add payee'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextFormField).at(0), '123');
        await tester.tap(find.text('Save'));
        await tester.pumpAndSettle();
        expect(find.text('An account number has 10 digits'), findsOneWidget);

        await tester.enterText(find.byType(TextFormField).at(0), '1000001003');
        await tester.enterText(find.byType(TextFormField).at(1), 'Chloe');
        await tester.tap(find.text('Save'));
        await tester.pumpAndSettle();
        expect(find.text('Chloe'), findsOneWidget);
        expect(find.textContaining('Chloe Dubois'), findsOneWidget);

        // --- Remove it ---
        await tester.tap(find.byTooltip('Remove'));
        await tester.pumpAndSettle();
        await tester.tap(find.widgetWithText(FilledButton, 'Remove'));
        await tester.pumpAndSettle();
        expect(find.textContaining('No saved payees yet'), findsOneWidget);
        await tester.pageBack();
        await tester.pumpAndSettle();

        // --- Deposit ---
        await tester.tap(find.text('Cash'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Deposit money'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextFormField).at(0), '250');
        await tester.tap(find.text('ADD MONEY'));
        for (var i = 0; i < 10; i++) {
          await tester.pump(const Duration(milliseconds: 100));
        }
        expect(find.textContaining('added to your account'), findsOneWidget);
        await tester.pumpAndSettle();
        await tester.pageBack(); // from the Cash options back to Home
        await tester.pumpAndSettle();
        expect(find.text('€1,250.00'), findsWidgets);

        // --- Withdraw needs the password; the server refuses a wrong one ---
        await tester.tap(find.text('Cash'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Withdraw cash'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextFormField).at(0), '100');
        await tester.tap(find.text('WITHDRAW'));
        await tester.pumpAndSettle();
        expect(
          find.text('Enter your password to confirm'),
          findsOneWidget,
        ); // blocked on the phone
        await tester.enterText(find.byType(TextFormField).at(2), 'wrong');
        await tester.tap(find.text('WITHDRAW'));
        await tester.pumpAndSettle();
        expect(find.text('Incorrect password'), findsOneWidget);
        await tester.enterText(find.byType(TextFormField).at(2), 'Password@123');
        await tester.tap(find.text('WITHDRAW'));
        for (var i = 0; i < 10; i++) {
          await tester.pump(const Duration(milliseconds: 100));
        }
        expect(lastWithdraw?['amount'], '100');
        await tester.pumpAndSettle();
        await tester.pageBack();
        await tester.pumpAndSettle();
        expect(find.text('€1,150.00'), findsWidgets);

        // --- Statement filters reach the server ---
        await tester.tap(find.text('History'));
        await tester.pumpAndSettle();
        expect(find.text('Statement'), findsOneWidget);
        await tester.tap(find.text('Money in'));
        await tester.pumpAndSettle();
        expect(historyQueries.last, contains('type=CREDIT'));
        await tester.enterText(find.byType(TextField), 'rent');
        await tester.testTextInput.receiveAction(TextInputAction.search);
        await tester.pumpAndSettle();
        expect(historyQueries.last, contains('q=rent'));
        await tester.tap(find.text('Clear'));
        await tester.pumpAndSettle();
        expect(historyQueries.last, isEmpty);
      },
      () => MockClient((request) async {
        final path = request.url.path;
        if (path == '/api/accounts' && request.method == 'GET') {
          return http.Response(
            jsonEncode([
              {
                'accountId': 1,
                'accountNumber': '1000001001',
                'accountHolderName': 'Louis Martin',
                'accountType': 'SAVINGS',
                'balance': balance,
                'status': 'ACTIVE',
              },
            ]),
            200,
          );
        }
        if (path == '/api/beneficiaries' && request.method == 'GET') {
          return http.Response(jsonEncode(payees), 200);
        }
        if (path == '/api/beneficiaries' && request.method == 'POST') {
          final body = jsonDecode(request.body) as Map<String, dynamic>;
          payees.add({
            'beneficiaryId': 1,
            'nickname': body['nickname'],
            'accountNumber': body['accountNumber'],
            'holderName': 'Chloe Dubois',
          });
          return http.Response(jsonEncode(payees.first), 201);
        }
        if (path == '/api/beneficiaries/1' && request.method == 'DELETE') {
          payees.clear();
          return http.Response('', 204);
        }
        if (path == '/api/accounts/1/deposit') {
          balance += 250;
          return http.Response(jsonEncode({'transactionId': 1}), 200);
        }
        if (path == '/api/accounts/1/withdraw') {
          final body = jsonDecode(request.body) as Map<String, dynamic>;
          if (body['password'] != 'Password@123') {
            return http.Response(
              jsonEncode({'error': 'Incorrect password'}),
              403,
            );
          }
          lastWithdraw = body;
          balance -= 100;
          return http.Response(jsonEncode({'transactionId': 2}), 200);
        }
        if (path == '/api/accounts/1/transactions') {
          historyQueries.add(request.url.query);
          return http.Response(jsonEncode([]), 200);
        }
        return http.Response(jsonEncode({'error': 'unexpected $path'}), 500);
      }),
    );
  });
}
