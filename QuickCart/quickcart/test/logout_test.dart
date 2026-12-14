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

void main() {
  testWidgets('logout removes the token and returns to login', (tester) async {
    FlutterSecureStorage.setMockInitialValues({});
    final auth = AuthViewModel();

    await http.runWithClient(
      () async {
        await auth.restoreSession();
        await auth.login(email: 'a@example.com', password: 'x');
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

        await tester.tap(find.byTooltip('Logout'));
        await tester.pumpAndSettle();
        await tester.tap(find.widgetWithText(ElevatedButton, 'Logout'));
        await tester.pumpAndSettle();
      },
      () => MockClient((request) async {
        if (request.url.path == '/api/auth/login') {
          return http.Response(
            '{"token":"abc","tokenType":"Bearer","userId":1,'
            '"name":"A","email":"a@example.com","role":"ADMIN"}',
            200,
          );
        }
        return http.Response('[]', 200);
      }),
    );

    expect(find.text('LOGIN'), findsOneWidget);
    expect(auth.isLoggedIn, false);
    expect(await const FlutterSecureStorage().read(key: 'jwt_token'), isNull);
  });
}
