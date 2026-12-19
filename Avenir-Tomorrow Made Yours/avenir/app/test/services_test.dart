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

Map<String, dynamic> _account(int id, String number, double balance) => {
  'accountId': id,
  'accountNumber': number,
  'accountHolderName': 'Louis Martin',
  'accountType': 'SAVINGS',
  'balance': balance,
  'status': 'ACTIVE',
};

Future<void> _pumpFor(WidgetTester tester) async {
  for (var i = 0; i < 10; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
}

void main() {
  testWidgets('eight services, with sub-services, bills, goals and own transfers', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues({'jwt_token': _token()});
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.75;
    addTearDown(tester.view.reset);

    final goals = <Map<String, dynamic>>[];
    Map<String, dynamic>? billRequest;
    var saved = 0.0;

    await http.runWithClient(
      () async {
        await tester.pumpWidget(const AvenirApp());
        await tester.pumpAndSettle();

        // --- Eight services on Home ---
        for (final label in [
          'Transfer', 'Cash', 'Payees', 'History',
          'Deposits', 'Loans', 'Bills', 'Goals',
        ]) {
          expect(find.text(label), findsOneWidget, reason: label);
        }

        // --- Transfer has three sub-services ---
        await tester.tap(find.text('Transfer'));
        await tester.pumpAndSettle();
        expect(find.text('To a saved payee'), findsOneWidget);
        expect(find.text('To a new account'), findsOneWidget);
        await tester.tap(find.text('Between my accounts'));
        await tester.pumpAndSettle();
        expect(find.text('To my account'), findsOneWidget); // a choice, not a typed number
        await tester.pageBack();
        await tester.pumpAndSettle();
        await tester.pageBack();
        await tester.pumpAndSettle();

        // --- Bills: five kinds, then one bill ---
        await tester.tap(find.text('Bills'));
        await tester.pumpAndSettle();
        for (final kind in [
          'Electricity', 'Water', 'Mobile recharge', 'Internet', 'TV and streaming',
        ]) {
          expect(find.text(kind), findsOneWidget, reason: kind);
        }
        await tester.tap(find.text('Water'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextFormField).at(0), '1');
        await tester.enterText(find.byType(TextFormField).at(1), '40');
        await tester.enterText(find.byType(TextFormField).at(2), 'Password@123');
        await tester.tap(find.text('PAY BILL'));
        await tester.pumpAndSettle();
        expect(find.textContaining('4 to 20 letters or digits'), findsOneWidget);
        expect(billRequest, isNull); // stopped on the phone

        await tester.enterText(find.byType(TextFormField).at(0), 'CN-12345');
        await tester.tap(find.text('PAY BILL'));
        await _pumpFor(tester);
        expect(billRequest?['category'], 'WATER');
        expect(billRequest?['provider'], 'AquaCity');
        expect(billRequest?['reference'], 'CN-12345');
        expect(find.textContaining('Water bill of'), findsOneWidget);
        await tester.pumpAndSettle();
        await tester.pageBack(); // the bills page back to Home
        await tester.pumpAndSettle();

        // --- Goals ---
        await tester.tap(find.text('Goals'));
        await tester.pumpAndSettle();
        expect(find.textContaining('No goals yet'), findsOneWidget);
        await tester.tap(find.text('New goal'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextFormField).at(0), 'Trip to Rome');
        await tester.enterText(find.byType(TextFormField).at(1), '1000');
        await tester.tap(find.text('Create'));
        await _pumpFor(tester);
        await tester.pumpAndSettle();
        expect(find.text('Trip to Rome'), findsOneWidget);

        await tester.tap(find.text('Add money'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextFormField).at(0), '400');
        await tester.tap(find.text('Save'));
        await _pumpFor(tester);
        await tester.pumpAndSettle();
        expect(saved, 400);
        expect(find.textContaining('€400.00 of €1,000.00'), findsOneWidget);
      },
      () => MockClient((request) async {
        final path = request.url.path;
        final method = request.method;
        if (path == '/api/accounts') {
          return http.Response(
            jsonEncode([
              _account(1, '1000001001', 5000),
              _account(2, '1000001002', 300),
            ]),
            200,
          );
        }
        if (path == '/api/notifications') {
          return http.Response(
            jsonEncode({'unreadCount': 0, 'notifications': []}),
            200,
          );
        }
        if (path == '/api/beneficiaries') return http.Response('[]', 200);
        if (path == '/api/bills/categories') {
          return http.Response(
            jsonEncode([
              {'key': 'WATER', 'label': 'Water', 'referenceLabel': 'Connection number',
               'providers': ['AquaCity', 'Hydro Board']},
            ]),
            200,
          );
        }
        if (path == '/api/bills/pay') {
          billRequest = jsonDecode(request.body) as Map<String, dynamic>;
          return http.Response(jsonEncode({'transactionId': 1}), 200);
        }
        Map<String, dynamic> goal() => {
          'goalId': 1,
          'name': 'Trip to Rome',
          'category': 'TRAVEL',
          'targetAmount': 1000.0,
          'savedAmount': saved,
          'deadline': null,
          'reached': false,
        };
        if (path == '/api/goals' && method == 'GET') {
          return http.Response(jsonEncode(goals), 200);
        }
        if (path == '/api/goals' && method == 'POST') {
          goals.add(goal());
          return http.Response(jsonEncode(goal()), 201);
        }
        if (path == '/api/goals/1/add') {
          saved += double.parse((jsonDecode(request.body) as Map)['amount'] as String);
          goals[0] = goal();
          return http.Response(jsonEncode(goal()), 200);
        }
        return http.Response(jsonEncode({'error': 'unexpected $path'}), 500);
      }),
    );
  });
}
