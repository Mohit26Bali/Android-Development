import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';

import 'package:splitmate/main.dart' as app;

// A pretend backend, so the test needs no server
final expenses = <Map<String, dynamic>>[];
bool owing = false; // makes Asha the one who owes
bool paid = false;
final sentTokens = <String?>[];

Map<String, dynamic> member(int id, String name) =>
    {'id': id, 'name': name, 'email': '$id@example.com'};

Future<http.Response> fakeBackend(http.Request request) async {
  http.Response reply(Object body, [int status = 200]) =>
      http.Response(jsonEncode(body), status,
          headers: {'content-type': 'application/json; charset=utf-8'});

  final path = request.url.path.replaceFirst('/api', '');

  if (path == '/auth/login') {
    final body = jsonDecode(request.body) as Map<String, dynamic>;
    if (body['password'] != 'Password@123') {
      return reply({'error': 'Invalid email or password'}, 401);
    }
    return reply(
        {'token': 'abc', 'memberId': 1, 'name': 'Asha', 'groupId': 1});
  }

  sentTokens.add(request.headers['Authorization']);

  if (path == '/groups/1') return reply({'id': 1, 'name': 'Flat 12'});
  if (path == '/groups/1/members') {
    return reply([member(1, 'Asha'), member(2, 'Bilal')]);
  }
  if (path == '/groups/1/balances') {
    final amount = expenses.isEmpty || paid ? 0 : 50;
    return reply([
      for (final (id, name, sign) in [(1, 'Asha', 1), (2, 'Bilal', -1)])
        {
          'memberId': id,
          'memberName': name,
          'totalPaid': 0,
          'totalShare': 0,
          'balance': amount * sign * (owing ? -1 : 1),
        }
    ]);
  }
  if (path == '/groups/1/expenses' && request.method == 'GET') {
    return reply(expenses);
  }
  if (path == '/groups/1/expenses') {
    final body = jsonDecode(request.body) as Map<String, dynamic>;
    final saved = {
      'id': 1,
      'description': body['description'],
      'amount': body['amount'],
      'paidByMemberId': body['paidByMemberId'],
      'paidByName': 'Asha',
      'expenseDate': body['expenseDate'],
      'shares': [
        {'memberId': 1, 'memberName': 'Asha', 'shareAmount': 50},
        {'memberId': 2, 'memberName': 'Bilal', 'shareAmount': 50},
      ],
    };
    expenses.add(saved);
    return reply(saved, 201);
  }
  // The logged-in member (Asha) pays, so the balances become zero
  if (path == '/groups/1/settle') {
    paid = true;
    return reply([], 201);
  }
  if (path == '/expenses/1' && request.method == 'DELETE') {
    expenses.clear();
    return http.Response('', 204);
  }
  return reply({'error': 'Unknown path $path'}, 404);
}

void main() {
  testWidgets('log in, add an expense, view it, delete it, log out',
      (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);

    await http.runWithClient(() async {
      app.main();
      await tester.pumpAndSettle();

      Future<void> tap(Finder finder) async {
        await tester.tap(finder);
        await tester.pumpAndSettle();
      }

      final fields = find.byType(TextFormField);
      await tester.enterText(fields.at(0), 'asha@example.com');
      await tester.enterText(fields.at(1), 'wrong');
      await tap(find.text('Log in'));
      expect(find.text('Invalid email or password'), findsOneWidget);

      await tester.enterText(fields.at(1), 'Password@123');
      await tap(find.text('Log in'));
      expect(find.text('Flat 12'), findsOneWidget);
      expect(find.text('No expenses yet'), findsOneWidget);

      // Add an expense, after checking that an empty form is refused
      await tap(find.text('Add expense'));
      await tester.ensureVisible(find.text('Save expense'));
      await tap(find.text('Save expense'));
      expect(find.text('Enter a description'), findsOneWidget);
      await tester.enterText(find.byType(TextFormField).at(0), 'Dinner');
      await tester.enterText(find.byType(TextFormField).at(1), '100');
      await tester.pump();
      expect(find.text('₹50.00 each'), findsOneWidget);
      await tap(find.text('Save expense'));
      expect(find.text('Expense saved'), findsOneWidget);
      expect(find.text('Paid by Asha · split between 2'), findsOneWidget);
      await tap(find.text('Done'));
      expect(find.text('Dinner'), findsOneWidget);
      expect(find.text('You get back ₹50.00'), findsOneWidget);

      Finder tab(String name) => find.descendant(
          of: find.byType(NavigationBar), matching: find.text(name));

      await tap(tab('Members'));
      expect(find.text('2@example.com'), findsOneWidget);
      await tap(tab('Balances'));
      expect(find.text('owes ₹50.00'), findsOneWidget);
      await tap(tab('Expenses'));
      await tap(find.text('Dinner'));
      expect(find.text('₹50.00'), findsNWidgets(2));
      await tap(find.byTooltip('Delete'));
      await tap(find.text('Delete'));
      expect(find.text('No expenses yet'), findsOneWidget);
      await tap(tab('Home'));

      // When you owe money, the Pay button clears it
      owing = true;
      await tap(find.byTooltip('Log out'));
      await tester.enterText(find.byType(TextFormField).at(0), 'a@b.com');
      await tester.enterText(
          find.byType(TextFormField).at(1), 'Password@123');
      await tap(find.text('Log in'));
      expect(find.text('Pay'), findsNothing); // nothing owed yet
      await tap(find.text('Add expense'));
      await tester.enterText(find.byType(TextFormField).at(0), 'Taxi');
      await tester.enterText(find.byType(TextFormField).at(1), '100');
      await tap(find.text('Save expense'));
      await tap(find.text('Done'));
      expect(find.text('You owe ₹50.00'), findsOneWidget);
      await tap(find.text('Pay'));
      await tap(find.text('Confirm'));
      expect(find.text('You are settled up'), findsOneWidget);
      expect(find.text('Pay'), findsNothing);

      await tap(find.byTooltip('Log out'));
      expect(find.text('Log in'), findsOneWidget);
    }, () => MockClient(fakeBackend));

    // Every request after login carried the token
    expect(sentTokens, isNotEmpty);
    expect(sentTokens.every((t) => t == 'Bearer abc'), isTrue);
  });
}
