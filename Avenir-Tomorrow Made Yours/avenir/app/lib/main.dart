import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'providers/account_provider.dart';
import 'providers/admin_provider.dart';
import 'providers/auth_provider.dart';
import 'screens/admin_screen.dart';
import 'screens/dashboard_screen.dart';
import 'screens/login_screen.dart';
import 'theme.dart';

void main() {
  runApp(const AvenirApp());
}

/// The root widget: makes the providers available to every screen.
class AvenirApp extends StatelessWidget {
  const AvenirApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()..restoreSession()),
        ChangeNotifierProvider(create: (_) => AccountProvider()),
        ChangeNotifierProvider(create: (_) => AdminProvider()),
      ],
      child: MaterialApp(
        title: 'Avenir Bank',
        debugShowCheckedModeBanner: false,
        theme: appTheme,
        home: const StartupScreen(),
      ),
    );
  }
}

/// Picks the screen from the login state and the role.
class StartupScreen extends StatelessWidget {
  const StartupScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();

    if (auth.isStarting) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    if (auth.user == null) return const LoginScreen();

    return auth.user!.isAdmin ? const AdminScreen() : const DashboardScreen();
  }
}
