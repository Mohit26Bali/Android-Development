import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'widgets/system_ui.dart';
import 'data/api_client.dart';
import 'data/local_storage.dart';
import 'repositories/auth_repository.dart';
import 'repositories/household_repository.dart';
import 'repositories/task_repository.dart';
import 'screens/home_shell.dart';
import 'screens/picker_screen.dart';
import 'services/auth_service.dart';
import 'services/household_service.dart';
import 'services/settings_service.dart';
import 'services/task_service.dart';
import 'utils/app_theme.dart';
import 'viewmodels/auth_viewmodel.dart';
import 'viewmodels/view_model_factory.dart';
import 'viewmodels/board_viewmodel.dart';
import 'viewmodels/home_viewmodel.dart';
import 'viewmodels/household_viewmodel.dart';
import 'viewmodels/server_settings_viewmodel.dart';
import 'viewmodels/tasks_viewmodel.dart';
import 'viewmodels/today_viewmodel.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);

  // Composition root: build the layers from the bottom up, each one getting what it needs.
  final storage = await LocalStorage.open();
  final api = ApiClient(); // ONE client, so every repository shares the base URL and the token

  final authRepository = ApiAuthRepository(api);
  final householdRepository = ApiHouseholdRepository(api);
  final taskRepository = ApiTaskRepository(api);

  final settingsService = SettingsService(api, storage)..load(); // restore the saved server address before the first request
  final authService = AuthService(authRepository, api, storage);
  final householdService = HouseholdService(householdRepository);
  final taskService = TaskService(taskRepository);

  final auth = AuthViewModel(authService);
  final household = HouseholdViewModel(householdService);
  final tasks = TasksViewModel(taskService);
  final home = HomeViewModel(tasks, household);

  // Wire the session to the data: after sign-in load the household (looking at your own tasks first), wipe it on sign-out,
  // and any 401 returns to the profile picker.
  api.onUnauthorized = () => auth.signOut(expired: true);
  auth.onSignedIn = () {
    tasks.viewingId = auth.me!.id;
    home.load();
  };
  auth.onSignedOut = () {
    tasks.clear();
    household.clear();
  };
  auth.restore();

  runApp(MultiProvider(
    providers: [
      // The factory builds the short-lived view models that pages and sheets own, so screens never touch the services.
      Provider<ViewModelFactory>.value(value: ViewModelFactory(taskService, householdService)),
      ChangeNotifierProvider.value(value: auth),
      ChangeNotifierProvider(create: (_) => ServerSettingsViewModel(settingsService)),
      ChangeNotifierProvider.value(value: household),
      ChangeNotifierProvider.value(value: tasks),
      ChangeNotifierProvider.value(value: home),
      ChangeNotifierProvider(create: (_) => TodayViewModel(taskService, tasks, household, auth)),
      ChangeNotifierProvider(create: (_) => BoardViewModel(taskService, tasks)),
    ],
    child: const CareCircleApp(),
  ));
}

class CareCircleApp extends StatelessWidget {
  const CareCircleApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'CareCircle',
        debugShowCheckedModeBanner: false,
        theme: CC.build(Brightness.light).copyWith(pageTransitionsTheme: appPageTransitions),
        darkTheme: CC.build(Brightness.dark).copyWith(pageTransitionsTheme: appPageTransitions),
        builder: (context, child) => SystemUiScope(child: child!),
        home: const _AuthGate(),
      );
}

/// Chooses what to show: a bouncing house while a saved sign-in is validated, the profile picker, or the app.
class _AuthGate extends StatelessWidget {
  const _AuthGate();
  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthViewModel>();
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 400),
      child: auth.checking
          ? const _Splash(key: ValueKey('splash'))
          : auth.signedIn
              ? const HomeShell(key: ValueKey('app'))
              : const PickerScreen(key: ValueKey('picker')),
    );
  }
}

class _Splash extends StatefulWidget {
  const _Splash({super.key});
  @override
  State<_Splash> createState() => _SplashState();
}

class _SplashState extends State<_Splash> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 900))..repeat(reverse: true);
  @override
  void dispose() { _c.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) => Scaffold(
        body: Center(
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            AnimatedBuilder(animation: _c, builder: (_, child) => Transform.translate(offset: Offset(0, -16 * Curves.easeInOut.transform(_c.value)), child: child), child: const Text('🏡', style: TextStyle(fontSize: 84))),
            const SizedBox(height: 10),
            Text('CareCircle', style: CC.head(size: 34, color: Theme.of(context).colorScheme.onSurface)),
          ]),
        ),
      );
}
