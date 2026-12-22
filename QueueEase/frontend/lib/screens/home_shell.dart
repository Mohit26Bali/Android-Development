import '../widgets/system_ui.dart';
import '../widgets/press_scale.dart';
import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../utils/app_theme.dart';
import '../viewmodels/bookings_viewmodel.dart';
import '../viewmodels/explore_viewmodel.dart';
import '../viewmodels/queue_viewmodel.dart';
import '../widgets/common.dart';
import 'home_screen.dart';
import 'profile_screen.dart';
import 'server_dialog.dart';
import 'tickets_screen.dart';

/// Other screens (e.g. the confirmation page) set this to ask the shell to switch tabs: 0 Explore, 1 Tickets, 2 Me.
final tabRequest = ValueNotifier<int?>(null);

/// The signed-in app: three tabs under a custom FLOATING pill navigation bar (the selected tab expands to show its
/// label). A light timer keeps queue numbers and tokens fresh while the app is open.
class HomeShell extends StatefulWidget {
  const HomeShell({super.key});
  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _tab = 0;
  Timer? _poll;

  @override
  void initState() {
    super.initState();
    tabRequest.addListener(_onTabRequest);
    // Refresh the fast-changing data (queues, tokens) every 10 seconds.
    _poll = Timer.periodic(const Duration(seconds: 10), (_) {
      context.read<ExploreViewModel>().load(silent: true);
      context.read<QueueViewModel>().load();
    });
  }

  @override
  void dispose() {
    tabRequest.removeListener(_onTabRequest);
    _poll?.cancel();
    super.dispose();
  }

  void _onTabRequest() {
    final t = tabRequest.value;
    if (t != null) {
      tabRequest.value = null;
      _goTo(t);
    }
  }

  void _goTo(int i) {
    HapticFeedback.selectionClick();
    setState(() => _tab = i);
  }

  @override
  Widget build(BuildContext context) {
    final explore = context.watch<ExploreViewModel>();
    final bookings = context.watch<BookingsViewModel>();
    final queue = context.watch<QueueViewModel>();
    final pages = [
      HomeScreen(onOpenProfile: () => _goTo(2)),
      TicketsScreen(onExplore: () => _goTo(0)),
      const ProfileScreen(),
    ];
    final badge = bookings.upcoming.length + queue.live.length;

    return Scaffold(
      extendBody: true,
      body: SafeArea(
        bottom: false,
        child: explore.loading && explore.venues.isEmpty
            ? const SkeletonList()
            : explore.error != null && explore.venues.isEmpty
                // Nothing cached and the server is unreachable: full-screen retry.
                ? ErrorView(
                    message: explore.error!.message,
                    isNetwork: explore.error!.isNetwork,
                    onRetry: explore.load,
                    onSettings: () => showServerDialog(context, onSaved: explore.load),
                  )
                : Column(children: [
                    // Offline banner: a background refresh failed but we still have older data to show.
                    if (explore.error != null)
                      Material(
                        color: QE.coral,
                        child: InkWell(
                          onTap: explore.load,
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
                            child: Row(children: [
                              const Icon(Icons.wifi_off, color: Colors.white, size: 18),
                              const SizedBox(width: 10),
                              Expanded(child: Text('${explore.error!.message}  Tap to retry.', maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 12.5))),
                            ]),
                          ),
                        ),
                      ),
                    Expanded(
                      child: AnimatedSwitcher(
                        duration: const Duration(milliseconds: 260),
                        child: KeyedSubtree(key: ValueKey(_tab), child: pages[_tab]),
                      ),
                    ),
                  ]),
      ),
      bottomNavigationBar: TextScaleCap(child: _FloatingNav(index: _tab, badge: badge, onChanged: _goTo)),
    );
  }
}

class _FloatingNav extends StatelessWidget {
  final int index, badge;
  final ValueChanged<int> onChanged;
  const _FloatingNav({required this.index, required this.badge, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(40, 0, 40, 14),
        child: Container(
          height: 66,
          padding: const EdgeInsets.all(7),
          decoration: BoxDecoration(
            color: dark ? QE.inkCard : QE.ink,
            borderRadius: BorderRadius.circular(34),
            border: Border.all(color: Colors.white.withValues(alpha: .08)),
            boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: .35), blurRadius: 24, offset: const Offset(0, 10))],
          ),
          child: Row(children: [
            _Item(icon: Icons.explore_outlined, active: Icons.explore, label: 'Explore', selected: index == 0, onTap: () => onChanged(0)),
            _Item(icon: Icons.confirmation_number_outlined, active: Icons.confirmation_number, label: 'Tickets', selected: index == 1, badge: badge, onTap: () => onChanged(1)),
            _Item(icon: Icons.person_outline, active: Icons.person, label: 'Me', selected: index == 2, onTap: () => onChanged(2)),
          ]),
        ),
      ),
    );
  }
}

/// A nav item: the selected one grows (flex) into a violet pill with its label; the others stay as icons.
class _Item extends StatelessWidget {
  final IconData icon, active;
  final String label;
  final bool selected;
  final int badge;
  final VoidCallback onTap;
  const _Item({required this.icon, required this.active, required this.label, required this.selected, required this.onTap, this.badge = 0});

  @override
  Widget build(BuildContext context) => Expanded(
        flex: selected ? 22 : 10,
        child: PressScale(
          selected: selected,
          behavior: HitTestBehavior.opaque,
          onTap: onTap,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 280),
            curve: Curves.easeOutCubic,
            decoration: BoxDecoration(color: selected ? QE.violet : Colors.transparent, borderRadius: BorderRadius.circular(28)),
            child: Center(
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                Badge(
                  isLabelVisible: badge > 0 && !selected,
                  label: Text('$badge'),
                  backgroundColor: QE.coral,
                  child: Icon(selected ? active : icon, color: selected ? Colors.white : Colors.white70, size: 24),
                ),
                if (selected) ...[
                  const SizedBox(width: 6),
                  Flexible(child: Text(label, maxLines: 1, overflow: TextOverflow.clip, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 13, letterSpacing: .3))),
                ],
              ]),
            ),
          ),
        ),
      );
}
