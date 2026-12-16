import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'data/api_client.dart';
import 'repositories/auth_repository.dart';
import 'repositories/expense_repository.dart';
import 'repositories/member_repository.dart';
import 'screens/home_screen.dart';
import 'screens/login_screen.dart';
import 'services/auth_service.dart';
import 'services/expense_service.dart';
import 'utils/app_theme.dart';
import 'viewmodels/add_expense_viewmodel.dart';
import 'viewmodels/auth_viewmodel.dart';
import 'viewmodels/dashboard_viewmodel.dart';

void main() {
  // Build the layers from the bottom up, each getting what it needs
  final api = ApiClient(); // one client, so everyone shares the token
  final authService = AuthService(AuthRepository(api), api);
  final expenseService = ExpenseService(
    ExpenseRepository(api),
    MemberRepository(api),
    authService,
  );

  runApp(
    // Makes the view models available to every screen
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthViewModel(authService)),
        ChangeNotifierProvider(
            create: (_) => DashboardViewModel(expenseService)),
        ChangeNotifierProvider(
            create: (_) => AddExpenseViewModel(expenseService)),
      ],
      child: const MyApp(),
    ),
  );
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    final loggedIn = context.watch<AuthViewModel>().user != null;

    return MaterialApp(
      title: 'SplitMate',
      debugShowCheckedModeBanner: false,
      theme: appTheme(),
      // Logging in or out switches the screen by itself
      home: loggedIn ? const HomeScreen() : const LoginScreen(),
    );
  }
}
