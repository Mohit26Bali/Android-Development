import 'dart:convert';

import 'package:avenir_app/main.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';

String _token(String role) {
  final payload = base64Url
      .encode(
        utf8.encode(
          jsonEncode({
            'sub': 'a@avenir.com',
            'name': 'Test',
            'role': role,
            'exp': DateTime.now().millisecondsSinceEpoch ~/ 1000 + 3600,
          }),
        ),
      )
      .replaceAll('=', '');
  return 'x.$payload.y';
}

Map<String, Object> _account(int id, String number) => {
  'accountId': id,
  'accountNumber': number,
  'accountHolderName': 'Louis Martin',
  'accountType': 'SAVINGS',
  'balance': 1000,
  'status': 'ACTIVE',
};

Map<String, Object> _line(int id, Map<String, Object> extra) => {
  'transactionId': id,
  'date': '2026-12-13T00:19:00',
  'amount': 500,
  'description': '',
  'status': 'SUCCESS',
  ...extra,
};

http.Client _server() => MockClient((request) async {
  Object body = [];
  switch (request.url.path) {
    case '/api/accounts':
    case '/api/admin/accounts':
      body = [_account(1, '1000001001'), _account(2, '1000001002')];
    case '/api/accounts/1/transactions':
      body = [
        _line(7, {'type': 'CREDIT'}),
        _line(6, {'type': 'DEBIT'}),
      ];
    case '/api/admin/summary':
      body = {
        'customers': 3,
        'accounts': 4,
        'blockedAccounts': 1,
        'totalDeposits': 250000.0,
        'transactions': 9,
        'transactionsToday': 2,
      };
    case '/api/admin/customers':
      body = [
        {'customerId': 1, 'name': 'Chloe Dubois', 'email': 'chloe@avenir.com'},
      ];
    case '/api/admin/transactions':
      body = [
        _line(6, {'fromAccountId': 1, 'toAccountId': 2}),
      ];
  }
  return http.Response.bytes(utf8.encode(jsonEncode(body)), 200);
});

void main() {
  testWidgets('history shows debit and credit', (tester) async {
    FlutterSecureStorage.setMockInitialValues({
      'jwt_token': _token('CUSTOMER'),
    });

    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.75;
    addTearDown(tester.view.reset);

    await http.runWithClient(() async {
      await tester.pumpWidget(const AvenirApp());
      await tester.pumpAndSettle();
      await tester.tap(find.text('SAVINGS ACCOUNT').first);
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('Statement'));
      await tester.tap(find.text('Statement'));
      await tester.pumpAndSettle();

      expect(find.text('+ €500.00'), findsOneWidget);
      expect(find.text('- €500.00'), findsOneWidget);
      expect(find.textContaining('ID 6'), findsOneWidget);
    }, _server);
  });

  testWidgets('admin sees the three lists and can log out', (tester) async {
    FlutterSecureStorage.setMockInitialValues({'jwt_token': _token('ADMIN')});

    await http.runWithClient(() async {
      await tester.pumpWidget(const AvenirApp());
      await tester.pumpAndSettle();
      // The overview comes first
      expect(find.text('€250,000.00'), findsOneWidget);
      expect(find.text('Blocked accounts'), findsOneWidget);

      await tester.tap(find.widgetWithText(Tab, 'Customers'));
      await tester.pumpAndSettle();
      expect(find.text('Chloe Dubois'), findsOneWidget);

      // The search box narrows the list
      await tester.enterText(find.byType(TextField), 'nobody');
      await tester.pumpAndSettle();
      expect(find.text('Chloe Dubois'), findsNothing);
      await tester.enterText(find.byType(TextField), 'chloe');
      await tester.pumpAndSettle();
      expect(find.text('Chloe Dubois'), findsOneWidget);
      await tester.enterText(find.byType(TextField), '');
      await tester.pumpAndSettle();

      await tester.tap(find.widgetWithText(Tab, 'Accounts'));
      await tester.pumpAndSettle();
      expect(find.textContaining('1000001002'), findsOneWidget);

      await tester.tap(find.widgetWithText(Tab, 'Transactions'));
      await tester.pumpAndSettle();
      expect(find.text('•••• 1001  →  •••• 1002'), findsOneWidget);

      await tester.tap(find.byTooltip('Logout'));
      await tester.pumpAndSettle();
      expect(find.text('LOGIN'), findsOneWidget);
    }, _server);
  });
}
