import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'widgets/system_ui.dart';
import 'viewmodels/account_viewmodel.dart';
import 'viewmodels/admin_viewmodel.dart';
import 'viewmodels/auth_viewmodel.dart';
import 'viewmodels/beneficiary_viewmodel.dart';
import 'viewmodels/bill_viewmodel.dart';
import 'viewmodels/goal_viewmodel.dart';
import 'viewmodels/support_viewmodel.dart';
import 'viewmodels/card_viewmodel.dart';
import 'viewmodels/deposit_viewmodel.dart';
import 'viewmodels/insights_viewmodel.dart';
import 'viewmodels/loan_viewmodel.dart';
import 'viewmodels/lock_viewmodel.dart';
import 'viewmodels/notification_viewmodel.dart';
import 'viewmodels/profile_viewmodel.dart';
import 'screens/home_shell.dart';
import 'widgets/lock_gate.dart';
import 'screens/admin_screen.dart';
import 'screens/login_screen.dart';
import 'theme.dart';

/// Lets code outside the navigator (the lock screen) close open screens.
final navigatorKey = GlobalKey<NavigatorState>();

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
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
        ChangeNotifierProvider(create: (_) => ProfileViewModel()),
        ChangeNotifierProvider(create: (_) => BeneficiaryViewModel()),
        ChangeNotifierProvider(create: (_) => CardViewModel()),
        ChangeNotifierProvider(create: (_) => NotificationViewModel()),
        ChangeNotifierProvider(create: (_) => InsightsViewModel()),
        ChangeNotifierProvider(create: (_) => DepositViewModel()),
        ChangeNotifierProvider(create: (_) => LoanViewModel()),
        ChangeNotifierProvider(create: (_) => BillViewModel()),
        ChangeNotifierProvider(create: (_) => GoalViewModel()),
        ChangeNotifierProvider(create: (_) => SupportViewModel()),
        ChangeNotifierProvider(create: (_) => LockViewModel()..load()),
      ],
      child: MaterialApp(
        title: 'Avenir Bank',
        navigatorKey: navigatorKey,
        debugShowCheckedModeBanner: false,
        theme: appTheme.copyWith(pageTransitionsTheme: appPageTransitions),
        // The lock covers everything while the app is locked
        builder: (context, child) => SystemUiScope(child: LockGate(child: child!)),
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

    return auth.user!.isAdmin ? const AdminScreen() : const HomeShell();
  }
}
