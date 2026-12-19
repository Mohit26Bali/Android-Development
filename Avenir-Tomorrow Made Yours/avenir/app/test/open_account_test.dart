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
            'sub': 'emma@avenir.com',
            'name': 'Emma Moreau',
            'role': 'CUSTOMER',
            'exp': DateTime.now().millisecondsSinceEpoch ~/ 1000 + 3600,
          }),
        ),
      )
      .replaceAll('=', '');
  return 'x.$payload.y';
}

void main() {
  testWidgets('a customer with no account opens one', (tester) async {
    FlutterSecureStorage.setMockInitialValues({'jwt_token': _token()});
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.75;
    addTearDown(tester.view.reset);

    final accounts = <Map<String, Object>>[];

    await http.runWithClient(
      () async {
        await tester.pumpWidget(const AvenirApp());
        await tester.pumpAndSettle();
        expect(find.text('You do not have an account yet.'), findsOneWidget);

        await tester.tap(find.text('Open New Account'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Savings account'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextField), 'Password@123');
        await tester.tap(find.widgetWithText(FilledButton, 'Open'));
        await tester.pumpAndSettle();

        expect(find.text('SAVINGS ACCOUNT'), findsOneWidget);
        expect(find.text('You do not have an account yet.'), findsNothing);
        expect(find.text('Your new account is open'), findsOneWidget);
      },
      () => MockClient((request) async {
        if (request.method == 'POST') {
          expect(jsonDecode(request.body), {
            'accountType': 'SAVINGS',
            'password': 'Password@123',
          });
          accounts.add({
            'accountId': 9,
            'accountNumber': '5550001234',
            'accountHolderName': 'Emma Moreau',
            'accountType': 'SAVINGS',
            'balance': 0,
            'status': 'ACTIVE',
          });
          return http.Response(jsonEncode(accounts.last), 201);
        }
        return http.Response(jsonEncode(accounts), 200);
      }),
    );
  });
}
