import 'dart:convert';

import 'package:avenir_app/main.dart';
import 'package:avenir_app/utils/emi.dart';
import 'package:avenir_app/utils/format.dart';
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
            'sub': 'louis@avenir.com',
            'name': 'Louis Martin',
            'role': role,
            'exp': DateTime.now().millisecondsSinceEpoch ~/ 1000 + 3600,
          }),
        ),
      )
      .replaceAll('=', '');
  return 'x.$payload.y';
}

Map<String, dynamic> _account(double balance) => {
  'accountId': 1,
  'accountNumber': '1000001001',
  'accountHolderName': 'Louis Martin',
  'accountType': 'SAVINGS',
  'balance': balance,
  'status': 'ACTIVE',
};

void _bigScreen(WidgetTester tester) {
  tester.view.physicalSize = const Size(1080, 2400);
  tester.view.devicePixelRatio = 2.75;
  addTearDown(tester.view.reset);
}

Future<void> _pumpFor(WidgetTester tester, [int steps = 10]) async {
  for (var i = 0; i < steps; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
}

void main() {
  testWidgets('open a fixed deposit, then take a loan and pay an installment', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues({'jwt_token': _token('CUSTOMER')});
    _bigScreen(tester);

    var balance = 50000.0;
    final deposits = <Map<String, dynamic>>[];
    final loans = <Map<String, dynamic>>[];
    Map<String, dynamic>? depositRequest;
    Map<String, dynamic>? loanRequest;
    String? paidWith;

    await http.runWithClient(
      () async {
        await tester.pumpWidget(const AvenirApp());
        await tester.pumpAndSettle();

        // --- Fixed deposit ---
        await tester.tap(find.text('Deposits'));
        await tester.pumpAndSettle();
        expect(find.textContaining('No fixed deposits yet'), findsOneWidget);
        expect(find.textContaining('12 months: 6.5%'), findsOneWidget);

        await tester.tap(find.text('New deposit'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextFormField).at(0), '500');
        await tester.enterText(find.byType(TextFormField).at(1), 'Password@123');
        await tester.tap(find.text('Open'));
        await tester.pumpAndSettle();
        expect(find.text('The smallest deposit is 1000'), findsOneWidget);

        await tester.enterText(find.byType(TextFormField).at(0), '5000');
        await tester.pumpAndSettle();
        // the live line: 5000 at 6.5% for 12 months
        expect(find.textContaining(formatMoney(5325)), findsOneWidget);
        await tester.tap(find.text('Open'));
        await _pumpFor(tester);
        expect(depositRequest?['months'], 12);
        expect(depositRequest?['password'], 'Password@123');
        await tester.pumpAndSettle();
        expect(find.text('ACTIVE'), findsOneWidget);
        expect(find.text('Close early'), findsOneWidget);
        await tester.pageBack();
        await tester.pumpAndSettle();

        // --- Loan ---
        await tester.tap(find.text('Loans'));
        await tester.pumpAndSettle();
        // Loans open a page of choices first
        expect(find.text('Home loan'), findsOneWidget);
        expect(find.text('Car loan'), findsOneWidget);
        expect(find.text('Education loan'), findsOneWidget);
        await tester.tap(find.text('Personal loan'));
        await tester.pumpAndSettle();
        // the calculator starts a quarter of the way up the amounts, half way up the months
        expect(
          find.text(formatMoney(Emi.monthly(25250, 10.5, 32))),
          findsOneWidget,
        );
        await tester.ensureVisible(find.text('APPLY FOR THIS LOAN'));
        await tester.tap(find.text('APPLY FOR THIS LOAN'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('•••• 1001'));
        await _pumpFor(tester);
        expect(loanRequest?['months'], 32);
        expect(loanRequest?['amount'], '25250.00');
        expect(loanRequest?['type'], 'PERSONAL');
        await tester.pumpAndSettle();
        expect(
          find.text('0 of 32 paid · ${formatMoney(Emi.monthly(25250, 10.5, 32) * 32)} left'),
          findsOneWidget,
        );

        await tester.scrollUntilVisible(
          find.text('Pay installment'),
          200,
          scrollable: find.byType(Scrollable).first,
        );
        await tester.tap(find.text('Pay installment'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextField).last, 'Password@123');
        await tester.tap(find.widgetWithText(FilledButton, 'Pay'));
        await _pumpFor(tester);
        expect(paidWith, 'Password@123');
        await tester.pumpAndSettle();
        expect(find.textContaining('1 of 32 paid'), findsOneWidget);
      },
      () => MockClient((request) async {
        final path = request.url.path;
        final method = request.method;
        if (path == '/api/accounts') {
          return http.Response(jsonEncode([_account(balance)]), 200);
        }
        if (path == '/api/notifications') {
          return http.Response(
            jsonEncode({'unreadCount': 0, 'notifications': []}),
            200,
          );
        }
        if (path == '/api/deposits/rates') {
          return http.Response(
            jsonEncode([
              {'months': 6, 'ratePercent': 5.5},
              {'months': 12, 'ratePercent': 6.5},
              {'months': 24, 'ratePercent': 7.0},
              {'months': 36, 'ratePercent': 7.5},
            ]),
            200,
          );
        }
        if (path == '/api/deposits' && method == 'GET') {
          return http.Response(jsonEncode(deposits), 200);
        }
        if (path == '/api/deposits' && method == 'POST') {
          depositRequest = jsonDecode(request.body) as Map<String, dynamic>;
          balance -= 5000;
          deposits.add({
            'depositId': 1,
            'accountId': 1,
            'accountNumber': '1000001001',
            'principal': 5000.0,
            'ratePercent': 6.5,
            'months': 12,
            'startDate': '2026-12-18',
            'maturityDate': '2027-12-18',
            'maturityAmount': 5325.0,
            'status': 'ACTIVE',
            'matured': false,
            'payoutAmount': null,
          });
          return http.Response(jsonEncode(deposits.first), 201);
        }
        Map<String, dynamic> loanJson(int paid) => {
          'loanId': 1,
          'accountId': 1,
          'accountNumber': '1000001001',
          'type': 'PERSONAL',
          'principal': 25250.0,
          'ratePercent': 10.5,
          'months': 32,
          'emi': Emi.monthly(25250, 10.5, 32),
          'paidInstallments': paid,
          'remaining': Emi.monthly(25250, 10.5, 32) * (32 - paid),
          'startDate': '2026-12-18',
          'status': 'ACTIVE',
        };
        if (path == '/api/loans/types') {
          return http.Response(
            jsonEncode([
              for (final t in [
                ['PERSONAL', 'Personal loan', 10.5, 1000, 100000, 3, 60],
                ['HOME', 'Home loan', 8.0, 20000, 500000, 12, 240],
                ['CAR', 'Car loan', 9.0, 5000, 200000, 12, 84],
                ['EDUCATION', 'Education loan', 7.0, 1000, 100000, 12, 120],
              ])
                {
                  'type': t[0],
                  'label': t[1],
                  'description': 'about ${t[1]}',
                  'ratePercent': t[2],
                  'minAmount': t[3],
                  'maxAmount': t[4],
                  'minMonths': t[5],
                  'maxMonths': t[6],
                },
            ]),
            200,
          );
        }
        if (path == '/api/loans' && method == 'GET') {
          return http.Response(jsonEncode(loans), 200);
        }
        if (path == '/api/loans' && method == 'POST') {
          loanRequest = jsonDecode(request.body) as Map<String, dynamic>;
          loans.add(loanJson(0));
          return http.Response(jsonEncode(loans.first), 201);
        }
        if (path == '/api/loans/1/pay') {
          paidWith = (jsonDecode(request.body) as Map)['password'] as String;
          loans[0] = loanJson(1);
          return http.Response(jsonEncode(loans.first), 200);
        }
        return http.Response(jsonEncode({'error': 'unexpected $path'}), 500);
      }),
    );
  });

  testWidgets('the app lock asks for the PIN, and five wrong PINs sign out', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues({'jwt_token': _token('CUSTOMER')});
    _bigScreen(tester);

    await http.runWithClient(
      () async {
        await tester.pumpWidget(const AvenirApp());
        await tester.pumpAndSettle();

        // Turn the lock on in Profile
        await tester.tap(find.byTooltip('Profile'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('App lock'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextFormField).at(0), '12');
        await tester.tap(find.text('Save PIN'));
        await tester.pumpAndSettle();
        expect(find.text('A PIN is exactly 4 digits'), findsOneWidget);
        await tester.enterText(find.byType(TextFormField).at(0), '1234');
        await tester.enterText(find.byType(TextFormField).at(1), '4321');
        await tester.tap(find.text('Save PIN'));
        await tester.pumpAndSettle();
        expect(find.text('The PINs do not match'), findsOneWidget);
        await tester.enterText(find.byType(TextFormField).at(1), '1234');
        await tester.tap(find.text('Save PIN'));
        await _pumpFor(tester);
        expect(find.text('App lock is on'), findsOneWidget);
        await tester.pumpAndSettle();

        // Leaving the app and coming back asks for the PIN
        tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
        tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
        await tester.pumpAndSettle();
        expect(find.text('Enter your PIN'), findsOneWidget);

        await tester.enterText(find.byType(TextField), '0000');
        await tester.pumpAndSettle();
        expect(find.text('Wrong PIN. 4 tries left'), findsOneWidget);

        await tester.enterText(find.byType(TextField), '1234');
        await tester.pumpAndSettle();
        expect(find.text('Enter your PIN'), findsNothing);

        // Turn it off again, with the right PIN
        await tester.tap(find.text('App lock'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextField), '1234');
        await tester.tap(find.text('Turn off'));
        await _pumpFor(tester);
        expect(find.text('App lock is off'), findsOneWidget);
        await tester.pumpAndSettle();

        // Turn it on once more; five wrong PINs then sign the user out
        await tester.tap(find.text('App lock'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextFormField).at(0), '1234');
        await tester.enterText(find.byType(TextFormField).at(1), '1234');
        await tester.tap(find.text('Save PIN'));
        await tester.pumpAndSettle();
        tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
        tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
        await tester.pumpAndSettle();
        for (var i = 0; i < 5; i++) {
          await tester.enterText(find.byType(TextField), '9999');
          await tester.pumpAndSettle();
        }
        expect(find.text('LOGIN'), findsOneWidget);
      },
      () => MockClient((request) async {
        final path = request.url.path;
        if (path == '/api/accounts') {
          return http.Response(jsonEncode([_account(1000)]), 200);
        }
        if (path == '/api/notifications') {
          return http.Response(
            jsonEncode({'unreadCount': 0, 'notifications': []}),
            200,
          );
        }
        if (path == '/api/profile') {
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
        return http.Response(jsonEncode({'error': 'unexpected $path'}), 500);
      }),
    );
  });

  testWidgets('the admin can block an account', (tester) async {
    FlutterSecureStorage.setMockInitialValues({'jwt_token': _token('ADMIN')});
    _bigScreen(tester);

    var blocked = false;
    final calls = <String>[];

    await http.runWithClient(
      () async {
        await tester.pumpWidget(const AvenirApp());
        await tester.pumpAndSettle();

        await tester.tap(find.widgetWithText(Tab, 'Accounts'));
        await tester.pumpAndSettle();
        expect(find.textContaining('ACTIVE'), findsOneWidget);

        await tester.tap(find.byTooltip('Block account'));
        await tester.pumpAndSettle();
        expect(find.text('Block this account?'), findsOneWidget);
        await tester.tap(find.widgetWithText(FilledButton, 'Block'));
        await _pumpFor(tester);
        expect(calls, contains('/api/admin/accounts/1/block'));
        expect(find.text('Account blocked'), findsOneWidget);
        await tester.pumpAndSettle();
        expect(find.textContaining('BLOCKED'), findsOneWidget);
        expect(find.byTooltip('Unblock account'), findsOneWidget);
      },
      () => MockClient((request) async {
        final path = request.url.path;
        calls.add(path);
        if (path == '/api/admin/accounts/1/block') {
          blocked = true;
          return http.Response(
            jsonEncode({..._account(1000), 'status': 'BLOCKED'}),
            200,
          );
        }
        if (path == '/api/admin/accounts') {
          return http.Response(
            jsonEncode([
              {..._account(1000), 'status': blocked ? 'BLOCKED' : 'ACTIVE'},
            ]),
            200,
          );
        }
        if (path == '/api/admin/summary') {
          return http.Response(
            jsonEncode({
              'customers': 1,
              'accounts': 1,
              'blockedAccounts': blocked ? 1 : 0,
              'totalDeposits': 1000.0,
              'transactions': 0,
              'transactionsToday': 0,
            }),
            200,
          );
        }
        return http.Response(jsonEncode([]), 200); // customers, transactions
      }),
    );
  });
}
