import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'data/api_client.dart';
import 'repositories/analytics_repository.dart';
import 'repositories/auth_repository.dart';
import 'repositories/expense_repository.dart';
import 'repositories/group_repository.dart';
import 'repositories/member_repository.dart';
import 'screens/groups_screen.dart';
import 'screens/home_screen.dart';
import 'screens/login_screen.dart';
import 'services/auth_service.dart';
import 'services/expense_service.dart';
import 'services/group_service.dart';
import 'utils/app_theme.dart';
import 'viewmodels/add_expense_viewmodel.dart';
import 'viewmodels/auth_viewmodel.dart';
import 'viewmodels/dashboard_viewmodel.dart';
import 'viewmodels/groups_viewmodel.dart';
import 'viewmodels/register_viewmodel.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  // Let the app draw behind the status and navigation bars
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);

  // Build the layers from the bottom up, each getting what it needs
  final api = ApiClient(); // one client, so everyone shares the token
  final authService = AuthService(AuthRepository(api), api);
  final groupService = GroupService(GroupRepository(api));
  final expenseService = ExpenseService(
    ExpenseRepository(api),
    MemberRepository(api),
    AnalyticsRepository(api),
    groupService,
  );

  runApp(
    // Makes the view models available to every screen
    MultiProvider(
      providers: [
        ChangeNotifierProvider(
            create: (_) => AuthViewModel(authService, groupService)),
        ChangeNotifierProvider(create: (_) => RegisterViewModel()),
        ChangeNotifierProvider(create: (_) => GroupsViewModel(groupService)),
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
    final hasGroup = context.watch<GroupsViewModel>().selected != null;

    return MaterialApp(
      title: 'SplitMate',
      debugShowCheckedModeBanner: false,
      // A short fade-and-rise between screens instead of Android's default
      theme: appTheme().copyWith(
        pageTransitionsTheme: const PageTransitionsTheme(
          builders: {
            TargetPlatform.android: FadeForwardsPageTransitionsBuilder(),
          },
        ),
      ),
      // Transparent system bars, with light or dark icons to suit the theme
      builder: (context, child) {
        final icons = Theme.of(context).brightness == Brightness.dark
            ? Brightness.light
            : Brightness.dark;
        return AnnotatedRegion<SystemUiOverlayStyle>(
          value: SystemUiOverlayStyle(
            statusBarColor: Colors.transparent,
            systemNavigationBarColor: Colors.transparent,
            systemNavigationBarContrastEnforced: false,
            statusBarIconBrightness: icons,
            systemNavigationBarIconBrightness: icons,
          ),
          child: child!,
        );
      },
      // Not logged in: Login. Logged in but no group open: your groups.
      // A group open: the app itself. State alone decides the screen.
      home: !loggedIn
          ? const LoginScreen()
          : hasGroup
              ? const HomeScreen()
              : const GroupsScreen(),
    );
  }
}
