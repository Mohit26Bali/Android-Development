import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';

import 'package:splitmate/main.dart' as app;

// A pretend backend, so the tests need no server
final expenses = <Map<String, dynamic>>[];
final sentTokens = <String?>[];
double ashaBalance = 0; // negative: Asha owes
bool groupCreated = false;
bool joinedFlat12 = true;
bool chenAdded = false;

void resetBackend({bool joined = true}) {
  expenses.clear();
  sentTokens.clear();
  ashaBalance = 0;
  groupCreated = false;
  chenAdded = false;
  joinedFlat12 = joined;
}

Map<String, dynamic> person(int id, String name) =>
    {'id': id, 'name': name, 'email': '$id@example.com'};

Map<String, dynamic> flat12() =>
    {'id': 1, 'name': 'Flat 12', 'joinCode': 'K7M2QX', 'memberCount': 2};

Map<String, dynamic> goa() =>
    {'id': 2, 'name': 'Goa Trip', 'joinCode': 'NEWCODE', 'memberCount': 1};

// An expense with its shares worked out the way the real backend does
Map<String, dynamic> buildExpense(Map<String, dynamic> body, int id) {
  final amount = (body['amount'] as num).toDouble();
  final type = (body['splitType'] as String?) ?? 'EQUAL';
  final names = {1: 'Asha', 2: 'Bilal'};
  final people = type == 'EQUAL'
      ? [
          for (final id in body['participantIds'] as List)
            {'memberId': id, 'value': 1}
        ]
      : [for (final s in body['splits'] as List) s as Map<String, dynamic>];
  final sum = people.fold<double>(
      0, (total, p) => total + (p['value'] as num).toDouble());

  double shareOf(Map<String, dynamic> p) {
    final value = (p['value'] as num).toDouble();
    return type == 'EXACT'
        ? value
        : type == 'PERCENT'
            ? amount * value / 100
            : amount * value / sum;
  }

  return {
    'id': id,
    'description': body['description'],
    'amount': body['amount'],
    'paidByMemberId': body['paidByMemberId'],
    'paidByName': 'Asha',
    'expenseDate': body['expenseDate'],
    'splitType': type,
    'category': body['category'] ?? 'OTHER',
    'shares': [
      for (final p in people)
        {
          'memberId': p['memberId'],
          'memberName': names[p['memberId']],
          'shareAmount': shareOf(p),
        },
    ],
  };
}

Future<http.Response> fakeBackend(http.Request request) async {
  http.Response reply(Object body, [int status = 200]) =>
      http.Response(jsonEncode(body), status,
          headers: {'content-type': 'application/json; charset=utf-8'});

  final path = request.url.path.replaceFirst('/api', '');
  final body = request.body.isEmpty
      ? <String, dynamic>{}
      : jsonDecode(request.body) as Map<String, dynamic>;

  if (path == '/auth/login') {
    if (body['password'] != 'Password@123') {
      return reply({'error': 'Invalid email or password'}, 401);
    }
    return reply({
      'token': 'abc',
      'memberId': 1,
      'name': 'Asha',
      'email': 'asha@example.com',
    });
  }
  if (path == '/auth/register') {
    return reply({
      'token': 'abc',
      'memberId': 9,
      'name': body['name'],
      'email': body['email'],
    }, 201);
  }

  sentTokens.add(request.headers['Authorization']);

  if (path == '/groups' && request.method == 'GET') {
    return reply([
      if (joinedFlat12) flat12(),
      if (groupCreated) goa(),
    ]);
  }
  if (path == '/groups') {
    groupCreated = true;
    return reply({...goa(), 'name': body['name']}, 201);
  }
  if (path == '/groups/join') {
    if (body['code'] != 'JOIN12') {
      return reply({'error': 'No group has that code'}, 404);
    }
    joinedFlat12 = true;
    return reply(flat12());
  }

  final inGoa = path.startsWith('/groups/2');
  if (path == '/groups/1' || path == '/groups/2') {
    return reply(inGoa ? goa() : flat12());
  }
  if (path.endsWith('/members') && request.method == 'POST') {
    // only one pretend account exists
    if (body['email'] != 'chen@new.com') {
      return reply({'error': 'No account has that email'}, 404);
    }
    chenAdded = true;
    return reply(person(3, 'Chen Wu'), 201);
  }
  if (path.endsWith('/members')) {
    return reply(inGoa
        ? [person(1, 'Asha')]
        : [person(1, 'Asha'), person(2, 'Bilal'), if (chenAdded) person(3, 'Chen Wu')]);
  }
  if (path.endsWith('/debts')) {
    // Asha and Bilal only: whoever is owed money is paid by the other
    if (inGoa || ashaBalance == 0) return reply([]);
    final owes = ashaBalance < 0;
    return reply([
      {
        'fromMemberId': owes ? 1 : 2,
        'fromName': owes ? 'Asha' : 'Bilal',
        'toMemberId': owes ? 2 : 1,
        'toName': owes ? 'Bilal' : 'Asha',
        'amount': ashaBalance.abs(),
      }
    ]);
  }
  if (path.endsWith('/balances')) {
    final amount = inGoa ? 0 : ashaBalance;
    return reply([
      {
        'memberId': 1,
        'memberName': 'Asha',
        'totalPaid': 0,
        'totalShare': 0,
        'paidBack': 0,
        'received': 0,
        'balance': amount,
      },
      if (!inGoa)
        {
          'memberId': 2,
          'memberName': 'Bilal',
          'totalPaid': 0,
          'totalShare': 0,
          'paidBack': 0,
          'received': 0,
          'balance': -ashaBalance,
        },
    ]);
  }
  if (path.endsWith('/analytics')) {
    final total = expenses.isEmpty || inGoa ? 0 : 100;
    final mine = total == 0
        ? []
        : [
            {
              'expenseId': 1,
              'description': expenses.first['description'],
              'amount': 50,
              'percent': 100
            }
          ];
    return reply({
      'total': total,
      'paid': [
        {'memberId': 1, 'memberName': 'Asha', 'amount': total, 'percent': 100}
      ],
      'used': [
        {'memberId': 1, 'memberName': 'Asha', 'amount': total / 2, 'percent': 50},
        {'memberId': 2, 'memberName': 'Bilal', 'amount': total / 2, 'percent': 50},
      ],
      'byCategory': total == 0
          ? []
          : [
              {'category': expenses.first['category'], 'amount': 100, 'percent': 100}
            ],
      'myByCategory': total == 0
          ? []
          : [
              {'category': expenses.first['category'], 'amount': 50, 'percent': 100}
            ],
      'myShareTotal': total == 0 ? 0 : 50,
      'myShare': mine,
      'myPaidTotal': total,
      'myPaid': total == 0 ? [] : [{...(mine.first as Map<String, dynamic>), 'amount': 100}],
    });
  }
  if (path.endsWith('/expenses') && request.method == 'GET') {
    return reply(inGoa ? [] : expenses);
  }
  if (path.startsWith('/expenses/') && request.method == 'PUT') {
    final id = int.parse(path.split('/').last);
    final index = expenses.indexWhere((expense) => expense['id'] == id);
    expenses[index] = {...buildExpense(body, id), 'edited': true};
    return reply(expenses[index]);
  }
  if (path.endsWith('/expenses')) {
    final saved = buildExpense(body, expenses.length + 1);
    expenses.add(saved);
    // the second expense makes Asha owe, to try the Pay button
    ashaBalance = expenses.length == 1 ? 50 : -50;
    return reply(saved, 201);
  }
  if (path.endsWith('/settle')) {
    final owed = -ashaBalance;
    final amount = (body['amount'] as num?)?.toDouble() ?? owed;
    if (amount > owed) {
      return reply({'error': 'You only owe ${owed.toStringAsFixed(2)}'}, 400);
    }
    ashaBalance += amount;
    return reply([], 201);
  }
  if (path.startsWith('/expenses/') && request.method == 'DELETE') {
    final id = int.parse(path.split('/').last);
    expenses.removeWhere((expense) => expense['id'] == id);
    return http.Response('', 204);
  }
  return reply({'error': 'Unknown path $path'}, 404);
}

void main() {
  void phone(WidgetTester tester) {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
  }

  testWidgets('log in, add, pay in parts, chart, switch group, log out',
      (tester) async {
    phone(tester);
    resetBackend();

    await http.runWithClient(() async {
      app.main();
      await tester.pumpAndSettle();

      Future<void> tap(Finder finder) async {
        await tester.tap(finder);
        await tester.pumpAndSettle();
      }

      Finder tab(String name) => find.descendant(
          of: find.byType(NavigationBar), matching: find.text(name));

      // scrolls the Home tab back to its top, where the balance card is
      Future<void> top() async {
        await tester.drag(find.byType(ListView).first, const Offset(0, 3000));
        await tester.pumpAndSettle();
      }

      // wrong password, then the right one; one group opens by itself
      final fields = find.byType(TextFormField);
      await tester.enterText(fields.at(0), 'asha@example.com');
      await tester.enterText(fields.at(1), 'wrong');
      await tap(find.text('Log in'));
      expect(find.text('Invalid email or password'), findsOneWidget);
      await tester.enterText(fields.at(1), 'Password@123');
      await tap(find.text('Log in'));
      expect(find.text('Flat 12'), findsOneWidget);
      // the empty-state picture is lower down: scroll to it, as a person would
      await tester.dragUntilVisible(find.text('No expenses yet'),
          find.byType(ListView).first, const Offset(0, -200));
      expect(find.text('No expenses yet'), findsOneWidget);
      expect(find.text('Everyone is settled up'), findsOneWidget);

      // the chart has nothing to show yet
      await tap(tab('Spending'));
      expect(find.text('No spending yet'), findsOneWidget);
      await tap(tab('Home'));

      // add an expense, after checking that an empty form is refused
      await tap(find.text('Add expense'));
      await tester.ensureVisible(find.text('Save expense'));
      await tap(find.text('Save expense'));
      expect(find.text('Enter a description'), findsOneWidget);
      await tester.enterText(find.byType(TextFormField).at(0), 'Dinner');
      await tester.enterText(find.byType(TextFormField).at(1), '100');
      await tester.pump();
      expect(find.text('₹50.00 each'), findsOneWidget);

      // the category is suggested from the description
      bool chosen(String label) =>
          tester.widget<ChoiceChip>(find.widgetWithText(ChoiceChip, label)).selected;
      expect(chosen('Food'), isTrue);
      // choosing one yourself stops the suggestions, even if the text changes
      await tester.ensureVisible(find.widgetWithText(ChoiceChip, 'Groceries'));
      await tap(find.widgetWithText(ChoiceChip, 'Groceries'));
      await tester.enterText(find.byType(TextFormField).at(0), 'Dinne');
      await tester.enterText(find.byType(TextFormField).at(0), 'Dinner');
      await tester.pump();
      expect(chosen('Groceries'), isTrue);
      expect(chosen('Food'), isFalse);
      // the payer can leave the split: it says so, and an old error disappears
      await tester.ensureVisible(find.widgetWithText(FilterChip, 'Asha'));
      await tap(find.widgetWithText(FilterChip, 'Asha'));
      expect(find.text('Choose at least two participants'), findsNothing);
      expect(find.text('Asha paid but is not sharing this expense, so gets all of it back.'), findsNothing);
      await tester.ensureVisible(find.widgetWithText(FilterChip, 'Asha'));
      await tap(find.widgetWithText(FilterChip, 'Asha'));
      await tester.ensureVisible(find.text('Save expense'));
      await tap(find.text('Save expense'));
      expect(find.text('Expense saved'), findsOneWidget);
      await tap(find.text('Done'));
      await top();
      expect(find.text('You get back ₹50.00'), findsOneWidget);
      // who pays whom: Bilal owes Asha
      expect(find.text('Bilal pays you'), findsOneWidget);

      // members, with the code to share
      await tap(tab('Members'));
      expect(find.text('2@example.com'), findsOneWidget);
      expect(find.text('Asha (You)'), findsOneWidget); // your own row says so
      expect(find.text('K7M2QX'), findsOneWidget);

      // the pie chart
      await tap(tab('Spending'));
      // "Mine" comes first: what each expense cost me
      expect(find.text('My share'), findsWidgets);
      expect(find.textContaining('Where your'), findsOneWidget);
      expect(find.text('Dinner'), findsOneWidget); // one slice per expense
      await tap(find.text('I paid'));
      expect(find.textContaining('The expenses you paid'), findsOneWidget);
      await tap(find.text('Group'));
      await tap(find.text('Used by'));
      expect(find.text('Bilal'), findsOneWidget);
      await tap(find.text('By category')); // what the group's money went on
      expect(find.text('Groceries'), findsOneWidget);
      await tap(find.text('Mine'));
      await tap(find.text('By category')); // and what mine went on
      expect(find.textContaining('What your'), findsOneWidget);

      // a second expense makes Asha owe 50
      await tap(tab('Home'));
      await tap(find.text('Add expense'));
      await tester.enterText(find.byType(TextFormField).at(0), 'Taxi');
      await tester.enterText(find.byType(TextFormField).at(1), '100');
      await tester.ensureVisible(find.text('Save expense'));
      await tap(find.text('Save expense'));
      await tap(find.text('Done'));
      await top();
      expect(find.text('You owe ₹50.00'), findsOneWidget);
      expect(find.text('You pay Bilal'), findsOneWidget); // and who gets it

      // pay 20 of the 50
      await top();
      await tap(find.text('Pay'));
      expect(find.text('Bilal: ₹50.00'), findsOneWidget); // who the money goes to
      await tester.enterText(find.byType(TextFormField), '20');
      await tap(find.text('Confirm'));
      await top();
      expect(find.text('You owe ₹30.00'), findsOneWidget);

      // more than owed is refused, then "Full" clears the rest
      await top();
      await tap(find.text('Pay'));
      await tester.enterText(find.byType(TextFormField), '100');
      await tap(find.text('Confirm'));
      expect(find.text('You only owe ₹30.00'), findsOneWidget);
      await tap(find.text('Full'));
      await tap(find.text('Confirm'));
      await top();
      expect(find.text('You are settled up'), findsOneWidget);
      expect(find.text('Pay'), findsNothing);
      expect(find.text('Everyone is settled up'), findsOneWidget);

      // delete an expense from the list
      await tap(tab('Expenses'));
      await tap(find.text('Dinner'));
      expect(find.text('Groceries'), findsOneWidget); // its category, on the details
      await tap(find.byTooltip('Delete'));
      await tap(find.text('Delete'));
      expect(find.text('Dinner'), findsNothing);
      expect(find.text('Taxi'), findsOneWidget);
      await tap(tab('Home'));

      // back arrows: another tab goes to Home, Home goes to your groups
      await tap(tab('Balances'));
      await tap(find.byTooltip('Back to Home'));
      expect(find.text('Flat 12'), findsOneWidget);
      // the Android back key does the same
      await tap(tab('Spending'));
      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
      expect(find.text('Flat 12'), findsOneWidget);
      await tap(find.byTooltip('Your groups'));
      expect(find.text('Your groups'), findsOneWidget);
      await tap(find.text('Flat 12'));

      // add a member by email
      await tap(tab('Members'));
      await tap(find.text('Add member'));
      await tester.enterText(find.byType(TextField), 'nobody@x.com');
      await tap(find.text('Add'));
      expect(find.text('No account has that email'), findsOneWidget);
      // the message hides itself after a few seconds, and then the button is free
      await tester.pump(const Duration(seconds: 6));
      await tester.pumpAndSettle();
      await tap(find.text('Add member'));
      await tester.enterText(find.byType(TextField), 'chen@new.com');
      await tap(find.text('Add'));
      expect(find.text('Member added'), findsOneWidget);
      expect(find.text('Chen Wu'), findsOneWidget); // now in the list
      await tap(tab('Home'));

      // the profile says who is logged in
      await tap(find.byTooltip('Profile'));
      expect(find.text('asha@example.com'), findsOneWidget);
      expect(find.text('Flat 12'), findsOneWidget);

      // back to the list of groups, and into the group again
      await tap(find.text('Switch group'));
      expect(find.text('Your groups'), findsOneWidget);
      expect(find.textContaining('code K7M2QX'), findsOneWidget);
      await tap(find.text('Flat 12'));
      await tester.dragUntilVisible(find.text('Taxi'),
          find.byType(ListView).first, const Offset(0, -200));
      expect(find.text('Taxi'), findsOneWidget);

      await tap(find.byTooltip('Profile'));
      await tap(find.text('Log out'));
      expect(find.text('Log in'), findsOneWidget);
    }, () => MockClient(fakeBackend));

    // every request after login carried the token
    expect(sentTokens, isNotEmpty);
    expect(sentTokens.every((t) => t == 'Bearer abc'), isTrue);
  });

  testWidgets('sign up with the password rules, create and join a group',
      (tester) async {
    phone(tester);
    resetBackend(joined: false); // a new person: no groups yet

    await http.runWithClient(() async {
      app.main();
      await tester.pumpAndSettle();

      Future<void> tap(Finder finder) async {
        await tester.tap(finder);
        await tester.pumpAndSettle();
      }

      await tap(find.text('New here? Create an account'));
      expect(find.text('Create account'), findsWidgets);

      final fields = find.byType(TextFormField);
      await tester.enterText(fields.at(0), 'Chen Wu');
      await tester.enterText(fields.at(1), 'chen@example.com');

      // a weak password: the checklist shows what is missing
      await tester.enterText(fields.at(2), 'abc');
      await tester.pump();
      expect(find.text('At least 8 characters'), findsOneWidget);
      await tester.ensureVisible(find.widgetWithText(FilledButton, 'Create account'));
      await tap(find.widgetWithText(FilledButton, 'Create account'));
      expect(find.text('Meet every rule below'), findsOneWidget);

      // a strong one goes through, and you land on the groups screen
      await tester.enterText(fields.at(2), 'Strong@123');
      await tap(find.widgetWithText(FilledButton, 'Create account'));
      expect(find.text('Your groups'), findsOneWidget);
      expect(find.text('No groups yet'), findsOneWidget);

      // create a group: you open it straight away
      await tap(find.text('New group'));
      await tester.enterText(find.byType(TextField), 'Goa Trip');
      await tap(find.text('Continue'));
      expect(find.text('Goa Trip'), findsOneWidget);
      expect(find.text('No expenses yet'), findsOneWidget);

      // switch to the list, and join another group with a code
      await tap(find.byTooltip('Profile'));
      expect(find.text('chen@example.com'), findsOneWidget);
      await tap(find.text('Switch group'));
      await tap(find.text('Join with code'));
      await tester.enterText(find.byType(TextField), 'WRONG1');
      await tap(find.text('Continue'));
      expect(find.text('No group has that code'), findsOneWidget);

      await tap(find.text('Join with code'));
      await tester.enterText(find.byType(TextField), 'JOIN12');
      await tap(find.text('Continue'));
      expect(find.text('Flat 12'), findsOneWidget);
    }, () => MockClient(fakeBackend));
  });

  testWidgets('split equally or by exact amounts, and edit an old split',
      (tester) async {
    phone(tester);
    resetBackend();

    await http.runWithClient(() async {
      app.main();
      await tester.pumpAndSettle();

      Future<void> tap(Finder finder) async {
        await tester.tap(finder);
        await tester.pumpAndSettle();
      }

      await tester.enterText(
          find.byType(TextFormField).at(0), 'asha@example.com');
      await tester.enterText(find.byType(TextFormField).at(1), 'Password@123');
      await tap(find.text('Log in'));

      // starts a new expense with a description and an amount
      Future<void> start(String name, String amount, String split) async {
        await tap(find.text('Add expense'));
        await tester.enterText(find.byType(TextFormField).at(0), name);
        await tester.enterText(find.byType(TextFormField).at(1), amount);
        await tester.ensureVisible(find.text(split));
        await tap(find.text(split));
      }

      Future<void> numbers(String first, String second) async {
        await tester.enterText(find.byType(TextFormField).at(2), first);
        await tester.enterText(find.byType(TextFormField).at(3), second);
        await tester.pump();
      }

      Future<void> save() async {
        await tester.ensureVisible(find.text('Save expense'));
        await tap(find.text('Save expense'));
      }

      // An expense saved long ago as a percentage split: the form no longer
      // offers that way, but the old expense must still open and save
      expenses.add(buildExpense({
        'description': 'Old rent',
        'amount': 100,
        'paidByMemberId': 1,
        'expenseDate': '2026-12-01',
        'splitType': 'PERCENT',
        'splits': [
          {'memberId': 1, 'value': 60},
          {'memberId': 2, 'value': 40},
        ],
      }, 1));

      // only Equal and Amounts are offered
      await start('Rent', '100', 'Amounts');
      expect(find.text('Equal'), findsOneWidget);
      expect(find.text('Percent'), findsNothing);
      expect(find.text('Shares'), findsNothing);

      // the box says how much is left, and a total that is off is refused
      await numbers('60', '30');
      expect(find.text('₹90.00 of ₹100.00 · ₹10.00 left'), findsOneWidget);
      await save();
      expect(find.text('The amounts add up to ₹90.00, not ₹100.00'),
          findsOneWidget);
      await numbers('60', '40');
      expect(find.text('All ₹100.00 is shared out'), findsOneWidget);
      await save();
      expect(find.text('Expense saved'), findsOneWidget);
      expect(find.text('₹60.00'), findsWidgets);
      expect(find.text('₹40.00'), findsWidgets);
      await tap(find.text('Done'));

      Future<void> openFromList(String name) async {
        await tap(find.descendant(
            of: find.byType(NavigationBar), matching: find.text('Expenses')));
        await tap(find.text(name));
      }

      // the details say how it was split
      await openFromList('Rent');
      expect(find.text('Split by exact amounts'), findsOneWidget);

      // edit it: the form starts filled in, and the new amounts show afterwards
      await tap(find.byTooltip('Edit'));
      expect(find.text('Edit expense'), findsOneWidget);
      expect(find.widgetWithText(TextFormField, 'Rent'), findsOneWidget); // filled in
      expect(find.widgetWithText(TextFormField, '60'), findsOneWidget);
      expect(
          tester.widget<ChoiceChip>(find.widgetWithText(ChoiceChip, 'Rent')).selected,
          isTrue); // and so is the category it was saved with
      await tester.enterText(find.byType(TextFormField).at(1), '200');
      await numbers('120', '80');
      await tester.ensureVisible(find.text('Save changes'));
      await tap(find.text('Save changes'));
      expect(find.text('Expense updated'), findsOneWidget);
      expect(find.text('₹200.00'), findsOneWidget);

      // the first message hides itself, so the next one proves the second save
      await tester.pump(const Duration(seconds: 6));
      await tester.pumpAndSettle();
      expect(find.text('Expense updated'), findsNothing);

      // the old percentage expense opens as exact amounts, and can be saved
      await openFromList('Old rent');
      expect(find.text('Split by percentage'), findsOneWidget);
      await tap(find.byTooltip('Edit'));
      expect(find.widgetWithText(TextFormField, '40'), findsOneWidget);
      await tester.ensureVisible(find.text('Save changes'));
      await tap(find.text('Save changes'));
      expect(find.text('Expense updated'), findsOneWidget);
    }, () => MockClient(fakeBackend));
  });
}
