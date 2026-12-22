import '../widgets/system_ui.dart';
import 'package:material_ui/material_ui.dart';

import 'cards_screen.dart';
import 'contact_screen.dart';
import 'dashboard_screen.dart';
import 'insights_screen.dart';

/// The customer's main frame: Home, Cards, Insights and Contact. The profile is opened from the top bar.
/// IndexedStack keeps the home tab alive, so coming back does not reload it.
class HomeShell extends StatefulWidget {
  const HomeShell({super.key});

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _index = 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(
        index: _index,
        // The profile is built only when opened, so it loads fresh each time
        children: [
          const DashboardScreen(),
          // Built only when opened, so each loads fresh every visit
          if (_index == 1) const CardsScreen() else const SizedBox.shrink(),
          if (_index == 2) const InsightsScreen() else const SizedBox.shrink(),
          if (_index == 3) const ContactScreen() else const SizedBox.shrink(),
        ],
      ),
      bottomNavigationBar: TextScaleCap(child: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (i) => setState(() => _index = i),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home),
            label: 'Home',
          ),
          NavigationDestination(
            icon: Icon(Icons.credit_card_outlined),
            selectedIcon: Icon(Icons.credit_card),
            label: 'Cards',
          ),
          NavigationDestination(
            icon: Icon(Icons.insights_outlined),
            selectedIcon: Icon(Icons.insights),
            label: 'Insights',
          ),
          NavigationDestination(
            icon: Icon(Icons.support_agent_outlined),
            selectedIcon: Icon(Icons.support_agent),
            label: 'Contact',
          ),
        ],
      )),
    );
  }
}
