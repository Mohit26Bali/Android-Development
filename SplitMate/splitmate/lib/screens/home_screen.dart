import 'package:material_ui/material_ui.dart';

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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      // IndexedStack shows one screen and keeps the others as they were
      body: IndexedStack(
        index: _tab,
        children: [
          DashboardScreen(onOpenTab: _open),
          const ExpenseListScreen(),
          const BalancesScreen(),
          const MembersScreen(),
        ],
      ),
      bottomNavigationBar: NavigationBar(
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
        ],
      ),
    );
  }
}
