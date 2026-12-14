import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:quickcart/main.dart';
import 'package:quickcart/viewmodels/auth_viewmodel.dart';
import 'package:quickcart/viewmodels/cart_viewmodel.dart';
import 'package:quickcart/viewmodels/product_viewmodel.dart';

const _session =
    '{"token":"abc","tokenType":"Bearer","userId":1,'
    '"name":"A","email":"a@example.com","role":"ADMIN"}';

http.Client _server() => MockClient((request) async {
  if (request.url.path == '/api/auth/login') {
    return http.Response(_session, 200);
  }
  if (request.url.path == '/api/auth/register') {
    return http.Response(_session, 201);
  }
  return http.Response('[]', 200);
});

Future<void> _pumpApp(WidgetTester tester) async {
  final auth = AuthViewModel()..restoreSession();
  await tester.pumpWidget(
    MultiProvider(
      providers: [
        ChangeNotifierProvider.value(value: auth),
        ChangeNotifierProvider(create: (_) => CartViewModel()),
        ChangeNotifierProvider(create: (_) => ProductViewModel()),
      ],
      child: const QuickCartApp(),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  testWidgets('login screen -> products -> logout -> login screen', (
    tester,
  ) async {
    await http.runWithClient(() async {
      await _pumpApp(tester);

      await tester.enterText(find.byType(TextFormField).at(0), 'a@example.com');
      await tester.enterText(find.byType(TextFormField).at(1), 'secret');
      await tester.tap(find.text('LOGIN'));
      await tester.pumpAndSettle();
      expect(find.byTooltip('Logout'), findsOneWidget);

      await tester.tap(find.byTooltip('Logout'));
      await tester.pumpAndSettle();
      await tester.tap(find.widgetWithText(ElevatedButton, 'Logout'));
      await tester.pumpAndSettle();
      expect(find.text('LOGIN'), findsOneWidget);

      // Logging in again must work
      await tester.enterText(find.byType(TextFormField).at(0), 'a@example.com');
      await tester.enterText(find.byType(TextFormField).at(1), 'secret');
      await tester.tap(find.text('LOGIN'));
      await tester.pumpAndSettle();
      expect(find.byTooltip('Logout'), findsOneWidget);
    }, _server);
  });

  testWidgets('register -> products -> logout -> login screen', (tester) async {
    await http.runWithClient(() async {
      await _pumpApp(tester);

      await tester.tap(find.text('CREATE NEW ACCOUNT'));
      await tester.pumpAndSettle();

      final fields = find.byType(TextFormField);
      await tester.enterText(fields.at(0), 'A');
      await tester.enterText(fields.at(1), 'a@example.com');
      await tester.enterText(fields.at(2), 'secret123');
      await tester.enterText(fields.at(3), 'secret123');
      await tester.ensureVisible(find.text('Register'));
      await tester.tap(find.text('Register'));
      await tester.pumpAndSettle();
      expect(find.byTooltip('Logout'), findsOneWidget);

      await tester.tap(find.byTooltip('Logout'));
      await tester.pumpAndSettle();
      await tester.tap(find.widgetWithText(ElevatedButton, 'Logout'));
      await tester.pumpAndSettle();
      expect(find.text('LOGIN'), findsOneWidget);
    }, _server);
  });
}
