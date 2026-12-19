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
  testWidgets('login shows the accounts, logout returns to login', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues({});
    tester.view.physicalSize = const Size(1080, 3600);
    tester.view.devicePixelRatio = 2.75;
    addTearDown(tester.view.reset);

    await http.runWithClient(
      () async {
        await tester.pumpWidget(const AvenirApp());
        await tester.pumpAndSettle();

        await tester.enterText(
          find.byType(TextFormField).at(0),
          'louis@avenir.com',
        );
        await tester.enterText(find.byType(TextFormField).at(1), 'secret');
        await tester.ensureVisible(find.text('LOGIN'));
        await tester.tap(find.text('LOGIN'));
        await tester.pumpAndSettle();

        expect(find.text('Welcome, Louis Martin'), findsOneWidget);
        // total balance card + the account card
        expect(find.text('€50,000.00'), findsNWidgets(2));
        expect(find.text('Transfer'), findsOneWidget);
        expect(find.text('History'), findsOneWidget);
        expect(find.text('•••• 1001'), findsOneWidget);

        await tester.tap(find.byTooltip('Profile'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Log out'));
        await tester.pumpAndSettle();
        await tester.tap(find.widgetWithText(FilledButton, 'Log out'));
        await tester.pumpAndSettle();
        expect(find.text('LOGIN'), findsOneWidget);
      },
      () => MockClient((request) async {
        if (request.url.path == '/api/auth/login') {
          return http.Response(jsonEncode({'token': _token()}), 200);
        }
        expect(request.headers['Authorization'], startsWith('Bearer '));
        if (request.url.path == '/api/profile') {
          return http.Response(
            jsonEncode({
              'name': 'Louis Martin',
              'email': 'louis@avenir.com',
              'phone': null,
              'role': 'CUSTOMER',
              'memberSince': null,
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
              'balance': 50000.00,
              'status': 'ACTIVE',
            },
          ]),
          200,
        );
      }),
    );
  });
}
