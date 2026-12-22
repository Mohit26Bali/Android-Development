import '../widgets/text_scale_cap.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'analytics_screen.dart';
import '../viewmodels/groups_viewmodel.dart';
import '../widgets/home_navigation.dart';
import 'balances_screen.dart';
import 'dashboard_screen.dart';
import 'expense_list_screen.dart';
import 'members_screen.dart';

// The four main screens, switched with the bar at the bottom
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _tab = 0;

  void _open(int tab) => setState(() => _tab = tab);

  // Back, from the arrow or the Android back key: another tab goes to Home,
  // and Home goes to your list of groups
  void _back() {
    if (_tab != 0) {
      _open(0);
    } else {
      context.read<GroupsViewModel>().switchGroup();
    }
  }

  @override
  Widget build(BuildContext context) {
    // PopScope takes over the Android back key. HomeNavigation lets each tab's
    // "<" ask for the same thing.
    return HomeNavigation(
      tab: _tab,
      back: _back,
      child: PopScope(
        canPop: false,
        onPopInvokedWithResult: (didPop, result) {
          if (!didPop) _back();
        },
        child: _scaffold(),
      ),
    );
  }

  Widget _scaffold() {
    return Scaffold(
      // IndexedStack shows one screen and keeps the others as they were
      body: IndexedStack(
        index: _tab,
        children: [
          DashboardScreen(onOpenTab: _open),
          const ExpenseListScreen(),
          const BalancesScreen(),
          const MembersScreen(),
          const AnalyticsScreen(),
        ],
      ),
      bottomNavigationBar: TextScaleCap(child: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: _open,
        destinations: const [
          NavigationDestination(
              icon: Icon(Icons.home_outlined), label: 'Home'),
          NavigationDestination(
              icon: Icon(Icons.receipt_long_outlined), label: 'Expenses'),
          NavigationDestination(
              icon: Icon(Icons.account_balance_wallet_outlined),
              label: 'Balances'),
          NavigationDestination(
              icon: Icon(Icons.group_outlined), label: 'Members'),
          NavigationDestination(
              icon: Icon(Icons.pie_chart_outline), label: 'Spending'),
        ],
      )),
    );
  }
}
