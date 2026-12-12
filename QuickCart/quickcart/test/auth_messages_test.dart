import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:quickcart/viewmodels/auth_viewmodel.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  Future<AuthViewModel> tryLogin(http.Client Function() server) async {
    late AuthViewModel auth;
    await http.runWithClient(() async {
      auth = AuthViewModel();
      expect(await auth.login(email: 'a@example.com', password: 'x'), false);
    }, server);
    return auth;
  }

  test('wrong password shows a plain message', () async {
    final auth = await tryLogin(
      () => MockClient((_) async => http.Response('{"error":"x"}', 401)),
    );
    expect(auth.errorMessage, 'Invalid email or password.');
  });

  test('server down shows a plain message, not the exception', () async {
    final auth = await tryLogin(
      () => MockClient((_) async => throw Exception('SocketException ...')),
    );
    expect(auth.errorMessage, startsWith('Cannot reach the server'));
  });

  test('duplicate email on register shows a plain message', () async {
    late AuthViewModel auth;
    await http.runWithClient(
      () async {
        auth = AuthViewModel();
        await auth.register(name: 'A', email: 'a@example.com', password: 'x');
      },
      () => MockClient((_) async => http.Response('', 409)),
    );
    expect(auth.errorMessage, contains('already registered'));
  });
}
