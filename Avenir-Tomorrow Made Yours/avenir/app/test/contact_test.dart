import 'dart:convert';

import 'package:avenir_app/main.dart';
import 'package:flutter/services.dart';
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
  testWidgets('the Contact tab: details, quick answers and a message to the bank', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues({'jwt_token': _token()});
    tester.view.physicalSize = const Size(1080, 3200);
    tester.view.devicePixelRatio = 2.75;
    addTearDown(tester.view.reset);

    // A pretend clipboard, as the test has no phone to copy to
    String? clipboard;
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
      SystemChannels.platform,
      (call) async {
        if (call.method == 'Clipboard.setData') {
          clipboard = (call.arguments as Map)['text'] as String?;
        }
        return null;
      },
    );
    addTearDown(
      () => tester.binding.defaultBinaryMessenger
          .setMockMethodCallHandler(SystemChannels.platform, null),
    );

    final tickets = <Map<String, dynamic>>[];
    Map<String, dynamic>? sent;

    await http.runWithClient(
      () async {
        await tester.pumpWidget(const AvenirApp());
        await tester.pumpAndSettle();

        await tester.tap(find.text('Contact'));
        await tester.pumpAndSettle();
        expect(find.text('Contact us'), findsOneWidget);
        expect(find.textContaining('+33 1 84 00 12 34'), findsOneWidget);
        expect(find.text('support@avenir-bank.example'), findsOneWidget);
        expect(find.text('Lost or stolen card?'), findsOneWidget);

        // Tapping a detail copies it
        await tester.tap(find.text('Email us'));
        for (var i = 0; i < 5; i++) {
          await tester.pump(const Duration(milliseconds: 100));
        }
        expect(find.text('Email address copied'), findsOneWidget);
        expect(clipboard, 'support@avenir-bank.example');
        await tester.pumpAndSettle();

        // A quick answer opens
        await tester.tap(find.text('I lost my card. What do I do?'));
        await tester.pumpAndSettle();
        expect(find.textContaining('tap Freeze'), findsOneWidget);

        // Write to the bank: a short message is stopped on the phone
        await tester.scrollUntilVisible(
          find.text('SEND US A MESSAGE'),
          300,
          scrollable: find.byType(Scrollable).first,
        );
        // a leftover "copied" message can sit on top of the button: clear it
        ScaffoldMessenger.of(tester.element(find.byType(Scaffold).first))
            .removeCurrentSnackBar();
        await tester.pumpAndSettle();
        await tester.tap(find.text('SEND US A MESSAGE'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextFormField).at(0), 'Hi');
        await tester.enterText(find.byType(TextFormField).at(1), 'short');
        await tester.tap(find.text('Send'));
        await tester.pumpAndSettle();
        expect(find.text('Give your message a short title'), findsOneWidget);
        expect(sent, isNull);

        await tester.enterText(find.byType(TextFormField).at(0), 'Card problem');
        await tester.enterText(
          find.byType(TextFormField).at(1),
          'My card was not accepted at a shop',
        );
        await tester.tap(find.text('Send'));
        for (var i = 0; i < 10; i++) {
          await tester.pump(const Duration(milliseconds: 100));
        }
        expect(sent?['subject'], 'Card problem');
        expect(sent?['category'], 'GENERAL');
        expect(find.textContaining('Message sent'), findsOneWidget);
        await tester.pumpAndSettle();

        // It now appears under "Your messages"
        await tester.scrollUntilVisible(
          find.textContaining('Request #1'),
          300,
          scrollable: find.byType(Scrollable).first,
        );
        expect(find.text('OPEN'), findsOneWidget);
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
            jsonEncode({'unreadCount': 0, 'notifications': []}),
            200,
          );
        }
        if (path == '/api/support' && request.method == 'GET') {
          return http.Response(jsonEncode(tickets), 200);
        }
        if (path == '/api/support' && request.method == 'POST') {
          sent = jsonDecode(request.body) as Map<String, dynamic>;
          tickets.add({
            'ticketId': 1,
            'category': sent!['category'],
            'subject': sent!['subject'],
            'message': sent!['message'],
            'status': 'OPEN',
            'createdAt': '2026-12-18T10:00:00',
          });
          return http.Response(jsonEncode(tickets.first), 201);
        }
        return http.Response(jsonEncode({'error': 'unexpected $path'}), 500);
      }),
    );
  });
}
