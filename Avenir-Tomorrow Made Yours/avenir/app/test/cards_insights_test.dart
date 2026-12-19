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
  testWidgets('notifications, freezing a card, and the insights charts', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues({'jwt_token': _token()});
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.75;
    addTearDown(tester.view.reset);

    var unread = 2;
    var frozen = false;
    var payAttempts = 0;

    Map<String, dynamic> card() => {
      'cardId': 1,
      'accountId': 1,
      'accountNumber': '1000001001',
      'last4': '9795',
      'holderName': 'LOUIS MARTIN',
      'expiry': '2030-12-18',
      'status': frozen ? 'FROZEN' : 'ACTIVE',
      'onlinePayments': true,
      'dailyLimit': 5000.00,
      'spentToday': 12.5,
    };

    await http.runWithClient(
      () async {
        await tester.pumpWidget(const AvenirApp());
        await tester.pumpAndSettle();

        // --- The bell shows 2 unread; opening the list and reading clears it
        expect(find.text('2'), findsOneWidget);
        await tester.tap(find.byTooltip('Notifications'));
        await tester.pumpAndSettle();
        expect(find.text('Money received'), findsOneWidget);
        expect(find.text('Card frozen'), findsOneWidget);
        await tester.tap(find.text('Mark all read'));
        await tester.pumpAndSettle();
        expect(find.text('Mark all read'), findsNothing);
        await tester.pageBack();
        await tester.pumpAndSettle();

        // --- Cards: freeze it, a payment is then refused, unfreeze it
        await tester.tap(find.text('Cards'));
        await tester.pumpAndSettle();
        expect(find.textContaining('9795'), findsOneWidget);
        expect(find.text('FROZEN'), findsNothing);

        await tester.tap(find.text('Freeze'));
        await tester.pumpAndSettle();
        expect(find.text('FROZEN'), findsOneWidget);
        expect(find.text('Unfreeze'), findsOneWidget);

        await tester.tap(find.text('Pay'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextFormField).at(0), 'Coffee Shop');
        await tester.enterText(find.byType(TextFormField).at(1), '4.50');
        await tester.tap(find.widgetWithText(FilledButton, 'Pay'));
        for (var i = 0; i < 10; i++) {
          await tester.pump(const Duration(milliseconds: 100));
        }
        expect(payAttempts, 1);
        expect(find.textContaining('This card is frozen'), findsOneWidget);

        await tester.pumpAndSettle();
        await tester.tap(find.text('Unfreeze'));
        await tester.pumpAndSettle();
        expect(find.text('FROZEN'), findsNothing);

        // --- A bad daily limit is stopped on the phone
        await tester.tap(find.text('Limits'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextFormField).at(0), '-5');
        await tester.tap(find.text('Save'));
        await tester.pumpAndSettle();
        expect(find.text('Enter a number, 0 or more'), findsOneWidget);
        await tester.tap(find.text('Cancel'));
        await tester.pumpAndSettle();

        // --- Insights: the summary, the chart titles and the recipients
        await tester.tap(find.text('Insights'));
        await tester.pumpAndSettle();
        expect(find.text('Out this month'), findsOneWidget);
        expect(find.text('€272.50'), findsOneWidget);
        expect(find.text('Where your money went'), findsOneWidget);
        expect(find.text('Card payments'), findsOneWidget);
        await tester.scrollUntilVisible(
          find.text('Chloe Dubois'),
          300,
          scrollable: find.byType(Scrollable).last,
        );
        expect(find.text('Chloe Dubois'), findsOneWidget);
      },
      () => MockClient((request) async {
        final path = request.url.path;
        if (path == '/api/accounts') {
          return http.Response(
            jsonEncode([
              {
                'accountId': 1,
                'accountNumber': '1000001001',
                'accountHolderName': 'Louis Martin',
                'accountType': 'SAVINGS',
                'balance': 1000.0,
                'status': 'ACTIVE',
              },
            ]),
            200,
          );
        }
        if (path == '/api/notifications') {
          return http.Response(
            jsonEncode({
              'unreadCount': unread,
              'notifications': [
                {
                  'notificationId': 1,
                  'type': 'CREDIT',
                  'title': 'Money received',
                  'message': '40 received from Chloe',
                  'read': unread == 0,
                  'createdAt': '2026-12-18T10:00:00',
                },
                {
                  'notificationId': 2,
                  'type': 'CARD',
                  'title': 'Card frozen',
                  'message': 'Your card ending 9795 is frozen.',
                  'read': unread == 0,
                  'createdAt': '2026-12-18T09:00:00',
                },
              ],
            }),
            200,
          );
        }
        if (path == '/api/notifications/read-all') {
          unread = 0;
          return http.Response(jsonEncode({'message': 'ok'}), 200);
        }
        if (path == '/api/cards') {
          return http.Response(jsonEncode([card()]), 200);
        }
        if (path == '/api/cards/1/freeze' || path == '/api/cards/1/unfreeze') {
          frozen = path.endsWith('/freeze');
          return http.Response(jsonEncode(card()), 200);
        }
        if (path == '/api/cards/1/pay') {
          payAttempts++;
          return http.Response(
            jsonEncode({'error': 'This card is frozen. Unfreeze it to pay'}),
            400,
          );
        }
        if (path == '/api/insights') {
          return http.Response(
            jsonEncode({
              'months': [
                for (final m in ['07', '08', '09', '10', '11', '12'])
                  {
                    'month': '2026-$m',
                    'moneyIn': m == '12' ? 500.0 : 0.0,
                    'moneyOut': m == '12' ? 272.5 : 0.0,
                  },
              ],
              'thisMonthIn': 500.0,
              'thisMonthOut': 272.5,
              'outBreakdown': [
                {'label': 'Transfers', 'amount': 260.0},
                {'label': 'Card payments', 'amount': 12.5},
              ],
              'topRecipients': [
                {'label': 'Chloe Dubois', 'amount': 260.0},
              ],
            }),
            200,
          );
        }
        return http.Response(jsonEncode({'error': 'unexpected $path'}), 500);
      }),
    );
  });
}
