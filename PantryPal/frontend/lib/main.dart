import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'widgets/system_ui.dart';
import 'data/api_client.dart';
import 'data/local_storage.dart';
import 'repositories/auth_repository.dart';
import 'repositories/pantry_repository.dart';
import 'repositories/recipe_repository.dart';
import 'repositories/shopping_repository.dart';
import 'screens/auth_screen.dart';
import 'screens/home_shell.dart';
import 'services/auth_service.dart';
import 'services/pantry_service.dart';
import 'services/recipe_service.dart';
import 'services/settings_service.dart';
import 'services/shopping_service.dart';
import 'utils/app_theme.dart';
import 'viewmodels/auth_form_viewmodel.dart';
import 'viewmodels/auth_viewmodel.dart';
import 'viewmodels/view_model_factory.dart';
import 'viewmodels/dashboard_viewmodel.dart';
import 'viewmodels/expiring_viewmodel.dart';
import 'viewmodels/pantry_viewmodel.dart';
import 'viewmodels/server_settings_viewmodel.dart';
import 'viewmodels/recipe_viewmodel.dart';
import 'viewmodels/shopping_viewmodel.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);

  // Build the layers from the bottom up, each one getting what it needs (the composition root).
  final storage = await LocalStorage.open();
  final api = ApiClient(); // ONE client, so every repository shares the base URL and the token

  final authRepository = ApiAuthRepository(api);
  final pantryRepository = ApiPantryRepository(api);
  final shoppingRepository = ApiShoppingRepository(api);
  final recipeRepository = ApiRecipeRepository(api);

  final settingsService = SettingsService(api, storage)..load(); // restore the saved server address before the first request
  final authService = AuthService(authRepository, api, storage);
  final pantryService = PantryService(pantryRepository);
  final shoppingService = ShoppingService(shoppingRepository);
  final recipeService = RecipeService(recipeRepository);

  final auth = AuthViewModel(authService);
  final pantry = PantryViewModel(pantryService);
  final shopping = ShoppingViewModel(shoppingService, pantry);
  final recipes = RecipeViewModel(recipeService, pantry, shopping);
  final dashboard = DashboardViewModel(pantry, recipes);
  final expiring = ExpiringViewModel(pantryService, pantry);

  // Wire the session to the data: load after sign-in, wipe on sign-out, and any 401 returns to the login screen.
  api.onUnauthorized = () => auth.signOut(expired: true);
  auth.onSignedIn = () {
    pantry.load();
    shopping.load(silent: true);
  };
  auth.onSignedOut = () {
    pantry.clear();
    shopping.clear();
    recipes.clear();
  };
  auth.restore();

  runApp(MultiProvider(
    providers: [
      // The pantry service is provided so screens that create their own short-lived view models (the item form and the item
      // details page) can build them.
      Provider<ViewModelFactory>.value(value: ViewModelFactory(pantryService)),
      ChangeNotifierProvider.value(value: auth),
      ChangeNotifierProvider(create: (_) => ServerSettingsViewModel(settingsService)),
      ChangeNotifierProvider(create: (_) => AuthFormViewModel(authService, auth)),
      ChangeNotifierProvider.value(value: pantry),
      ChangeNotifierProvider.value(value: shopping),
      ChangeNotifierProvider.value(value: recipes),
      ChangeNotifierProvider.value(value: dashboard),
      ChangeNotifierProvider.value(value: expiring),
    ],
    child: const PantryPalApp(),
  ));
}

class PantryPalApp extends StatelessWidget {
  const PantryPalApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'PantryPal',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.build(Brightness.light).copyWith(pageTransitionsTheme: appPageTransitions),
        darkTheme: AppTheme.build(Brightness.dark).copyWith(pageTransitionsTheme: appPageTransitions),
        builder: (context, child) => SystemUiScope(child: child!),
        home: const _AuthGate(),
      );
}

/// Chooses what to show: a splash while validating a saved token, the login screen, or the app.
class _AuthGate extends StatelessWidget {
  const _AuthGate();
  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthViewModel>();
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 350),
      child: auth.checking
          ? const _Splash(key: ValueKey('splash'))
          : auth.signedIn
              ? const HomeShell(key: ValueKey('app'))
              : const AuthScreen(key: ValueKey('auth')),
    );
  }
}

/// Shown while a saved login is being validated: the logo gently pulses.
class _Splash extends StatefulWidget {
  const _Splash({super.key});
  @override
  State<_Splash> createState() => _SplashState();
}

class _SplashState extends State<_Splash> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1100))..repeat(reverse: true);

  @override
  void dispose() { _c.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: const Color(0xFF0B6641),
        body: Center(
          child: ScaleTransition(
            scale: Tween(begin: .92, end: 1.05).animate(CurvedAnimation(parent: _c, curve: Curves.easeInOut)),
            child: Image.asset('assets/branding/logo_symbol.png', height: 120),
          ),
        ),
      );
}
