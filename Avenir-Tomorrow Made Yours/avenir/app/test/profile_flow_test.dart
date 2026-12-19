import 'dart:convert';

import 'package:avenir_app/main.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';

String _token(String name) {
  final payload = base64Url
      .encode(
        utf8.encode(
          jsonEncode({
            'sub': 'zed@example.com',
            'name': name,
            'role': 'CUSTOMER',
            'exp': DateTime.now().millisecondsSinceEpoch ~/ 1000 + 3600,
          }),
        ),
      )
      .replaceAll('=', '');
  return 'x.$payload.y';
}

void main() {
  testWidgets('sign up, then edit the profile and change the password', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues({});
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.75;
    addTearDown(tester.view.reset);

    var name = 'Zed Tester';
    String? sentPassword;
    final calls = <String>[];

    await http.runWithClient(
      () async {
        await tester.pumpWidget(const AvenirApp());
        await tester.pumpAndSettle();

        // Login screen -> sign up
        await tester.tap(find.text('New to Avenir? Create an account'));
        await tester.pumpAndSettle();

        // A weak password is refused before anything is sent
        final fields = find.byType(TextFormField);
        await tester.enterText(fields.at(0), 'Zed Tester');
        await tester.enterText(fields.at(1), 'zed@example.com');
        await tester.enterText(fields.at(3), 'weak');
        await tester.enterText(fields.at(4), 'weak');
        await tester.ensureVisible(find.text('CREATE ACCOUNT'));
        await tester.tap(find.text('CREATE ACCOUNT'));
        await tester.pumpAndSettle();
        expect(find.text('Choose a stronger password'), findsOneWidget);
        expect(calls, isNot(contains('/api/auth/register')));

        await tester.enterText(fields.at(3), 'Strong@123');
        await tester.enterText(fields.at(4), 'Strong@123');
        await tester.ensureVisible(find.text('CREATE ACCOUNT'));
        await tester.tap(find.text('CREATE ACCOUNT'));
        await tester.pumpAndSettle();

        // Signed up and logged in: the home screen is showing
        expect(find.text('Welcome, Zed Tester'), findsOneWidget);

        // Profile tab: edit the name
        await tester.tap(find.byTooltip('Profile'));
        await tester.pumpAndSettle();
        expect(find.text('zed@example.com'), findsOneWidget);
        await tester.tap(find.text('Edit profile'));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextFormField).at(0), 'Zed Q');
        await tester.tap(find.text('Save'));
        // pump in steps: pumpAndSettle would wait until the snackbar is gone
        for (var i = 0; i < 10; i++) {
          await tester.pump(const Duration(milliseconds: 100));
        }
        expect(find.text('Profile updated'), findsOneWidget);
        await tester.pumpAndSettle();
        expect(find.text('Zed Q'), findsWidgets);

        // Change the password
        await tester.tap(find.text('Change password'));
        await tester.pumpAndSettle();
        final pw = find.byType(TextFormField);
        await tester.enterText(pw.at(0), 'Strong@123');
        await tester.enterText(pw.at(1), 'Newer@1234');
        await tester.enterText(pw.at(2), 'Newer@1234');
        await tester.ensureVisible(find.text('CHANGE PASSWORD'));
        await tester.tap(find.text('CHANGE PASSWORD'));
        for (var i = 0; i < 10; i++) {
          await tester.pump(const Duration(milliseconds: 100));
        }
        expect(find.text('Password changed'), findsOneWidget);
        expect(sentPassword, 'Newer@1234');
      },
      () => MockClient((request) async {
        calls.add(request.url.path);
        final path = request.url.path;
        if (path == '/api/auth/register') {
          return http.Response(jsonEncode({'token': _token(name)}), 201);
        }
        if (path == '/api/profile' && request.method == 'PUT') {
          name = (jsonDecode(request.body) as Map)['name'] as String;
          return http.Response(jsonEncode({'token': _token(name)}), 200);
        }
        if (path == '/api/profile') {
          return http.Response(
            jsonEncode({
              'name': name,
              'email': 'zed@example.com',
              'phone': null,
              'role': 'CUSTOMER',
              'memberSince': '2026-12-18T00:02:19',
            }),
            200,
          );
        }
        if (path == '/api/profile/password') {
          sentPassword = (jsonDecode(request.body) as Map)['newPassword'];
          return http.Response(jsonEncode({'message': 'Password changed'}), 200);
        }
        return http.Response(jsonEncode([]), 200); // no accounts yet
      }),
    );
  });
}
