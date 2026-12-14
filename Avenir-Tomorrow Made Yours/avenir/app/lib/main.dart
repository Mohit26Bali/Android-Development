import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'viewmodels/account_viewmodel.dart';
import 'viewmodels/admin_viewmodel.dart';
import 'viewmodels/auth_viewmodel.dart';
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
        ChangeNotifierProvider(
          create: (_) => AuthViewModel()..restoreSession(),
        ),
        ChangeNotifierProvider(create: (_) => AccountViewModel()),
        ChangeNotifierProvider(create: (_) => AdminViewModel()),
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
    final auth = context.watch<AuthViewModel>();

    if (auth.isStarting) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    if (auth.user == null) return const LoginScreen();

    return auth.user!.isAdmin ? const AdminScreen() : const DashboardScreen();
  }
}
