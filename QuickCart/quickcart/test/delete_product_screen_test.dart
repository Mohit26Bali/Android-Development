import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:quickcart/models/product.dart';
import 'package:quickcart/screens/product_detail_screen.dart';
import 'package:quickcart/viewmodels/auth_viewmodel.dart';
import 'package:quickcart/viewmodels/cart_viewmodel.dart';
import 'package:quickcart/viewmodels/product_viewmodel.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() => FlutterSecureStorage.setMockInitialValues({'jwt_token': 'abc'}));

  testWidgets('delete only happens after the dialog is confirmed', (
    tester,
  ) async {
    final methods = <String>[];

    await http.runWithClient(
      () async {
        // Only admins see the Delete button
        final auth = AuthViewModel();
        await auth.login(email: 'admin@example.com', password: 'x');
        methods.clear();

        await tester.pumpWidget(
          MultiProvider(
            providers: [
              ChangeNotifierProvider.value(value: auth),
              ChangeNotifierProvider(create: (_) => CartViewModel()),
              ChangeNotifierProvider(create: (_) => ProductViewModel()),
            ],
            child: const MaterialApp(
              home: ProductDetailScreen(
                product: Product(
                  id: 205,
                  name: 'Ring Light',
                  price: 599,
                  category: 'Video',
                  description: 'Clip-on light',
                ),
              ),
            ),
          ),
        );

        await tester.tap(find.text('Delete'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Cancel'));
        await tester.pumpAndSettle();
        expect(methods, isEmpty);

        await tester.tap(find.text('Delete'));
        await tester.pumpAndSettle();
        await tester.tap(find.widgetWithText(TextButton, 'Delete'));
        await tester.pumpAndSettle();
        expect(methods, ['DELETE', 'GET']);
      },
      () => MockClient((request) async {
        if (request.url.path == '/api/auth/login') {
          return http.Response(
            '{"token":"abc","tokenType":"Bearer","userId":1,'
            '"name":"A","email":"admin@example.com","role":"ADMIN"}',
            200,
          );
        }
        methods.add(request.method);
        return request.method == 'DELETE'
            ? http.Response('', 204)
            : http.Response('[]', 200);
      }),
    );
  });
}
