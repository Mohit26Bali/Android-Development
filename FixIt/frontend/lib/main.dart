import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'widgets/system_ui.dart';
import 'data/api_client.dart';
import 'data/local_storage.dart';
import 'repositories/auth_repository.dart';
import 'repositories/request_repository.dart';
import 'screens/auth_screen.dart';
import 'screens/home_shell.dart';
import 'services/auth_service.dart';
import 'services/request_service.dart';
import 'services/settings_service.dart';
import 'utils/app_theme.dart';
import 'viewmodels/auth_form_viewmodel.dart';
import 'viewmodels/auth_viewmodel.dart';
import 'viewmodels/view_model_factory.dart';
import 'viewmodels/dashboard_viewmodel.dart';
import 'viewmodels/requests_viewmodel.dart';
import 'viewmodels/server_settings_viewmodel.dart';
import 'widgets/common.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);

  // Composition root: build the layers from the bottom up, each one getting what it needs.
  final storage = await LocalStorage.open();
  final api = ApiClient(); // ONE client, so every repository shares the base URL and the token

  final authRepository = ApiAuthRepository(api);
  final requestRepository = ApiRequestRepository(api);

  final settingsService = SettingsService(api, storage)..load(); // restore the saved server address before the first request
  final authService = AuthService(authRepository, api, storage);
  final requestService = RequestService(requestRepository);

  final auth = AuthViewModel(authService);
  final requests = RequestsViewModel(requestService);

  // Wire the session to the data: load after sign-in, wipe on sign-out, reload when the role changes
  // (the backend returns different data for a resident than for a technician), and any 401 returns to the login screen.
  api.onUnauthorized = () => auth.signOut(expired: true);
  auth.onSignedIn = requests.load;
  auth.onSignedOut = requests.clear;
  auth.onRoleChanged = () {
    requests.clear();
    requests.load();
  };
  auth.restore();

  runApp(MultiProvider(
    providers: [
      // The service is provided too, so each list tab, the wizard, the details page and the status sheet can build their own view models.
      Provider<ViewModelFactory>.value(value: ViewModelFactory(requestService)),
      ChangeNotifierProvider.value(value: auth),
      ChangeNotifierProvider(create: (_) => AuthFormViewModel(authService, auth)),
      ChangeNotifierProvider(create: (_) => ServerSettingsViewModel(settingsService)),
      ChangeNotifierProvider.value(value: requests),
      ChangeNotifierProvider(create: (_) => DashboardViewModel(requestService, requests)),
    ],
    child: const FixItApp(),
  ));
}

class FixItApp extends StatelessWidget {
  const FixItApp({super.key});
  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthViewModel>();
    // The ROLE decides the look: residents get the light "concrete" theme; technicians (and the login screen) get the
    // dark "control room" theme. The theme animates between the two.
    final light = auth.signedIn && !auth.isTechnician;
    return MaterialApp(
      title: 'FixIt',
      debugShowCheckedModeBanner: false,
      theme: FX.build(Brightness.light).copyWith(pageTransitionsTheme: appPageTransitions),
      darkTheme: FX.build(Brightness.dark).copyWith(pageTransitionsTheme: appPageTransitions),
      themeMode: light ? ThemeMode.light : ThemeMode.dark,
      themeAnimationDuration: const Duration(milliseconds: 450),
      builder: (context, child) => SystemUiScope(child: Stack(children: [child!, const _RoleWipe()])),
      home: const _AuthGate(),
    );
  }
}

/// Chooses what to show: a splash while a saved login is validated, the login screen, or the app.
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
              : const AuthScreen(key: ValueKey('auth')),
    );
  }
}

class _Splash extends StatelessWidget {
  const _Splash({super.key});
  @override
  Widget build(BuildContext context) => const Scaffold(
        backgroundColor: FX.graphite,
        body: Column(children: [
          HazardStripe(height: 16, animate: true),
          Expanded(child: Center(child: Icon(Icons.build_rounded, color: FX.hazard, size: 72))),
          HazardStripe(height: 16, animate: true),
        ]),
      );
}

/// The ROLE-SWAP transition: when the role changes, a hazard-striped panel sweeps across the screen announcing the new mode.
/// AuthViewModel starts it first and changes the role/theme ~380 ms later, so the change happens while the panel covers the screen.
class _RoleWipe extends StatefulWidget {
  const _RoleWipe();
  @override
  State<_RoleWipe> createState() => _RoleWipeState();
}

class _RoleWipeState extends State<_RoleWipe> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1250));
  int _seen = 0;
  String _label = '';

  @override
  void dispose() { _c.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthViewModel>();
    if (auth.swapEpoch != _seen) {
      _seen = auth.swapEpoch;
      // At this moment user.role is still the OLD role, so the announced mode is the other one.
      _label = auth.isTechnician ? 'RESIDENT MODE' : 'TECHNICIAN MODE';
      WidgetsBinding.instance.addPostFrameCallback((_) => _c.forward(from: 0));
    }
    return IgnorePointer(
      child: AnimatedBuilder(
        animation: _c,
        builder: (_, _) {
          final t = _c.value;
          if (t == 0 || t == 1) return const SizedBox.shrink();
          // 0 - .3: slide in from the left; .3 - .6: hold while the app re-themes underneath; .6 - 1: slide out to the right.
          final x = t < .3 ? -1 + Curves.easeOutCubic.transform(t / .3) : t < .6 ? 0.0 : Curves.easeInCubic.transform((t - .6) / .4);
          final width = MediaQuery.of(context).size.width;
          return Transform.translate(
            offset: Offset(width * x, 0),
            child: Container(
              color: FX.graphite,
              child: Column(children: [
                const HazardStripe(height: 40, stripeWidth: 26),
                Expanded(child: Center(child: Column(mainAxisSize: MainAxisSize.min, children: [
                  const Icon(Icons.swap_horiz_rounded, color: FX.hazard, size: 64),
                  const SizedBox(height: 8),
                  Text(_label, style: FX.head(size: 54, color: Colors.white, spacing: 3)),
                ]))),
                const HazardStripe(height: 40, stripeWidth: 26),
              ]),
            ),
          );
        },
      ),
    );
  }
}
