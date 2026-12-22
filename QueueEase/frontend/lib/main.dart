import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'widgets/system_ui.dart';
import 'data/api_client.dart';
import 'data/local_storage.dart';
import 'repositories/auth_repository.dart';
import 'repositories/booking_repository.dart';
import 'repositories/queue_repository.dart';
import 'repositories/venue_repository.dart';
import 'screens/auth_screen.dart';
import 'screens/home_shell.dart';
import 'services/auth_service.dart';
import 'services/booking_service.dart';
import 'services/queue_service.dart';
import 'services/settings_service.dart';
import 'services/venue_service.dart';
import 'utils/app_theme.dart';
import 'viewmodels/auth_form_viewmodel.dart';
import 'viewmodels/auth_viewmodel.dart';
import 'viewmodels/view_model_factory.dart';
import 'viewmodels/bookings_viewmodel.dart';
import 'viewmodels/explore_viewmodel.dart';
import 'viewmodels/queue_viewmodel.dart';
import 'viewmodels/server_settings_viewmodel.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);

  // Build the layers from the bottom up, each one getting what it needs (the composition root).
  final storage = await LocalStorage.open();
  final api = ApiClient(); // ONE client, so every repository shares the base URL and the token

  final authRepository = ApiAuthRepository(api);
  final venueRepository = ApiVenueRepository(api);
  final bookingRepository = ApiBookingRepository(api);
  final queueRepository = ApiQueueRepository(api);

  final settingsService = SettingsService(api, storage)..load(); // restore the saved server address before the first request
  final authService = AuthService(authRepository, api, storage);
  final venueService = VenueService(venueRepository);
  final bookingService = BookingService(bookingRepository);
  final queueService = QueueService(queueRepository);

  final auth = AuthViewModel(authService);
  final explore = ExploreViewModel(venueService);
  final bookings = BookingsViewModel(bookingService);
  final queue = QueueViewModel(queueService);

  // Wire the session to the data: load after sign-in, wipe on sign-out, and any 401 returns to the login screen.
  api.onUnauthorized = () => auth.signOut(expired: true);
  auth.onSignedIn = () {
    explore.load();
    bookings.load();
    queue.load();
  };
  auth.onSignedOut = () {
    explore.clear();
    bookings.clear();
    queue.clear();
  };
  auth.restore();

  runApp(MultiProvider(
    providers: [
      // The factory builds the short-lived view models that pages and sheets own, so screens never touch the services.
      Provider<ViewModelFactory>.value(value: ViewModelFactory(venueService, bookingService, queueService)),
      ChangeNotifierProvider.value(value: auth),
      ChangeNotifierProvider(create: (_) => AuthFormViewModel(authService, auth)),
      ChangeNotifierProvider(create: (_) => ServerSettingsViewModel(settingsService)),
      ChangeNotifierProvider.value(value: explore),
      ChangeNotifierProvider.value(value: bookings),
      ChangeNotifierProvider.value(value: queue),
    ],
    child: const QueueEaseApp(),
  ));
}

class QueueEaseApp extends StatelessWidget {
  const QueueEaseApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'QueueEase',
        debugShowCheckedModeBanner: false,
        theme: QE.build(Brightness.light).copyWith(pageTransitionsTheme: appPageTransitions),
        darkTheme: QE.build(Brightness.dark).copyWith(pageTransitionsTheme: appPageTransitions),
        builder: (context, child) => SystemUiScope(child: child!),
        home: const _AuthGate(),
      );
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

/// Shown while a saved login is validated: a ticket icon gently pulses on the ink background.
class _Splash extends StatefulWidget {
  const _Splash({super.key});
  @override
  State<_Splash> createState() => _SplashState();
}

class _SplashState extends State<_Splash> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1000))..repeat(reverse: true);
  @override
  void dispose() { _c.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: QE.ink,
        body: Center(
          child: ScaleTransition(
            scale: Tween(begin: .9, end: 1.08).animate(CurvedAnimation(parent: _c, curve: Curves.easeInOut)),
            child: const Icon(Icons.confirmation_number, color: QE.violetLight, size: 72),
          ),
        ),
      );
}
