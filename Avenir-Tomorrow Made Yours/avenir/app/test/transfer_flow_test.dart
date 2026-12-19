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
  testWidgets('details -> transfer -> confirmation -> new balance', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues({'jwt_token': _token()});
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.75;
    addTearDown(tester.view.reset);

    var balance = 1000.0;
    final sent = <Map<String, dynamic>>[];

    await http.runWithClient(
      () async {
        await tester.pumpWidget(const AvenirApp());
        await tester.pumpAndSettle();

        await tester.tap(find.text('SAVINGS ACCOUNT'));
        await tester.pumpAndSettle();
        expect(find.text('Account Details'), findsOneWidget);
        await tester.tap(find.text('Transfer from this account'));
        await tester.pumpAndSettle();

        final fields = find.byType(TextFormField);
        Future<void> submit(String to, String amount) async {
          await tester.enterText(fields.at(0), to);
          await tester.enterText(fields.at(1), amount);
          await tester.ensureVisible(find.text('TRANSFER'));
          await tester.tap(find.text('TRANSFER'));
          await tester.pumpAndSettle();
        }

        // Blocked on the phone, nothing is sent
        await submit('1000001001', '10');
        expect(find.textContaining('must be different'), findsOneWidget);
        await submit('1000001003', '1001');
        expect(find.text('Insufficient balance'), findsOneWidget);
        await submit('1000001003', '-5');
        expect(find.text('Enter an amount above zero'), findsOneWidget);
        expect(sent, isEmpty);

        await submit('1000001003', '250');
        await tester.enterText(
          find.descendant(
            of: find.byType(AlertDialog),
            matching: find.byType(TextField),
          ),
          'Password@123',
        );
        await tester.tap(find.text('Send'));
        await tester.pumpAndSettle();
        expect(find.text('Transaction ID: 7'), findsNothing);
        expect(find.textContaining('Transaction ID: 7'), findsOneWidget);
        expect(sent.single['toAccountNumber'], '1000001003');
        expect(sent.single['password'], 'Password@123');

        await tester.tap(find.text('DONE'));
        await tester.pumpAndSettle();
        expect(find.text('€750.00'), findsNWidgets(2));
      },
      () => MockClient((request) async {
        if (request.url.path == '/api/beneficiaries') {
          return http.Response(jsonEncode([]), 200);
        }
        if (request.url.path == '/api/transfers') {
          sent.add(jsonDecode(request.body) as Map<String, dynamic>);
          balance -= 250;
          return http.Response(
            jsonEncode({
              'transactionId': 7,
              'amount': 250,
              'status': 'SUCCESS',
              'message': 'Fund transfer completed successfully',
            }),
            200,
          );
        }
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
      }),
    );
  });
}
