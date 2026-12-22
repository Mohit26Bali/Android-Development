import '../widgets/system_ui.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../viewmodels/pantry_viewmodel.dart';
import '../viewmodels/recipe_viewmodel.dart';
import '../widgets/common.dart';
import 'cook_screen.dart';
import 'dashboard_screen.dart';
import 'expiring_screen.dart';
import 'item_form.dart';
import 'pantry_screen.dart';
import 'server_dialog.dart';
import 'shopping_screen.dart';

/// Bottom navigation with five tabs. Only the tab index lives here (pure UI state); all data comes from the view models.
class HomeShell extends StatefulWidget {
  const HomeShell({super.key});
  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _tab = 0;

  void goTo(int i) {
    HapticFeedback.selectionClick();
    setState(() => _tab = i);
  }

  @override
  Widget build(BuildContext context) {
    final pantry = context.watch<PantryViewModel>();
    final urgentCook = context.watch<RecipeViewModel>().hasUrgentWin;
    final summary = pantry.summary;
    final pages = [
      DashboardScreen(onNavigate: goTo),
      const PantryScreen(),
      const CookScreen(),
      const ShoppingScreen(),
      const ExpiringScreen(),
    ];
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: pantry.loading && summary == null
            ? const SkeletonList()
            : pantry.error != null && summary == null
                // Nothing cached and the server is unreachable: full-screen retry.
                ? ErrorView(
                    message: pantry.error!.message,
                    isNetwork: pantry.error!.isNetwork,
                    onRetry: pantry.load,
                    onSettings: () => showServerDialog(context, onSaved: pantry.load))
                : AnimatedSwitcher(
                    duration: const Duration(milliseconds: 250),
                    child: KeyedSubtree(key: ValueKey(_tab), child: pages[_tab]),
                  ),
      ),
      floatingActionButton: _tab == 1 || _tab == 0
          ? FloatingActionButton.extended(
              onPressed: () => showItemForm(context),
              icon: const Icon(Icons.add),
              label: const Text('Add item'))
          : null,
      bottomNavigationBar: TextScaleCap(child: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: goTo,
        destinations: [
          const NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home), label: 'Home'),
          const NavigationDestination(icon: Icon(Icons.kitchen_outlined), selectedIcon: Icon(Icons.kitchen), label: 'Pantry'),
          NavigationDestination(
            icon: Badge(isLabelVisible: urgentCook, smallSize: 8, child: const Icon(Icons.soup_kitchen_outlined)),
            selectedIcon: const Icon(Icons.soup_kitchen),
            label: 'Cook'),
          NavigationDestination(
            icon: Badge(isLabelVisible: (summary?.shoppingListCount ?? 0) > 0, label: Text('${summary?.shoppingListCount ?? 0}'), child: const Icon(Icons.shopping_cart_outlined)),
            selectedIcon: const Icon(Icons.shopping_cart),
            label: 'Shopping'),
          NavigationDestination(
            icon: Badge(isLabelVisible: ((summary?.expiringSoon ?? 0) + (summary?.expired ?? 0)) > 0, child: const Icon(Icons.hourglass_bottom_outlined)),
            selectedIcon: const Icon(Icons.hourglass_bottom),
            label: 'Expiring'),
        ],
      )),
    );
  }
}
