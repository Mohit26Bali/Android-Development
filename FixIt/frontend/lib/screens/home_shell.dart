import '../widgets/system_ui.dart';
import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../utils/app_theme.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/requests_viewmodel.dart';
import '../widgets/common.dart';
import 'create_request_screen.dart';
import 'dashboard_screen.dart';
import 'profile_screen.dart';
import 'request_details_screen.dart';
import 'requests_screen.dart';
import 'server_dialog.dart';

/// Other screens can ask the shell to switch tabs: 0 Home, 1 Requests, 2 Urgent, 3 Me.
final tabRequest = ValueNotifier<int?>(null);

/// The signed-in app. Navigation is a NOTCHED bottom bar with a big centre action button, a layout of its own
/// (the other apps use different bars). The centre button changes with the role:
///  - resident: "+" to report a problem
///  - technician: a bolt that jumps to the most urgent unresolved job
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
    // Technicians especially need new reports to appear without a manual refresh: poll quietly every 15 seconds.
    _poll = Timer.periodic(const Duration(seconds: 15), (_) => context.read<RequestsViewModel>().load(silent: true));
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
    final state = context.watch<RequestsViewModel>();
    final auth = context.watch<AuthViewModel>();
    final tech = auth.isTechnician;
    final pages = [
      DashboardScreen(onNavigate: _goTo),
      const RequestsScreen(),
      const RequestsScreen(urgentOnly: true),
      const ProfileScreen(),
    ];
    final urgent = state.urgentBadge;

    return Scaffold(
      extendBody: true,
      body: SafeArea(
        bottom: false,
        child: state.loading && state.overview == null
            ? const SkeletonList()
            : state.error != null && state.overview == null
                // Nothing cached and the server is unreachable: full-screen retry.
                ? ErrorView(
                    message: state.error!.message,
                    isNetwork: state.error!.isNetwork,
                    onRetry: state.load,
                    onSettings: () => showServerDialog(context, onSaved: state.load),
                  )
                : Column(children: [
                    if (state.error != null)
                      Material(
                        color: FX.high,
                        child: InkWell(
                          onTap: state.load,
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
                            child: Row(children: [
                              const Icon(Icons.wifi_off, color: Colors.white, size: 18),
                              const SizedBox(width: 10),
                              Expanded(child: Text('${state.error!.message}  Tap to retry.', maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 12.5))),
                            ]),
                          ),
                        ),
                      ),
                    Expanded(child: AnimatedSwitcher(duration: const Duration(milliseconds: 240), child: KeyedSubtree(key: ValueKey('$_tab-$tech'), child: pages[_tab]))),
                  ]),
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerDocked,
      floatingActionButton: SizedBox(
        width: 70, height: 70,
        child: FloatingActionButton(
          heroTag: 'main-fab',
          backgroundColor: FX.hazard,
          foregroundColor: FX.graphite,
          elevation: 6,
          shape: const CircleBorder(side: BorderSide(color: FX.graphite, width: 4)),
          tooltip: tech ? 'Next job' : 'Report a problem',
          onPressed: () {
            HapticFeedback.mediumImpact();
            if (tech) {
              final job = state.nextJob;
              if (job == null) {
                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('No open jobs. Nice work!')));
              } else {
                Navigator.push(context, MaterialPageRoute(builder: (_) => RequestDetailsScreen(requestId: job.id)));
              }
            } else {
              Navigator.push(context, MaterialPageRoute(fullscreenDialog: true, builder: (_) => const CreateRequestScreen()));
            }
          },
          child: Icon(tech ? Icons.bolt_rounded : Icons.add_rounded, size: 40),
        ),
      ),
      bottomNavigationBar: TextScaleCap(child: BottomAppBar(
        shape: const CircularNotchedRectangle(),
        notchMargin: 9,
        height: 70,
        padding: EdgeInsets.zero,
        color: tech ? FX.steel : FX.graphite,
        surfaceTintColor: Colors.transparent,
        child: Row(mainAxisAlignment: MainAxisAlignment.spaceAround, children: [
          _NavItem(icon: Icons.dashboard_outlined, active: Icons.dashboard, label: 'HOME', selected: _tab == 0, onTap: () => _goTo(0)),
          _NavItem(icon: Icons.list_alt_outlined, active: Icons.list_alt, label: 'JOBS', selected: _tab == 1, onTap: () => _goTo(1)),
          const SizedBox(width: 64), // space for the docked centre button
          _NavItem(icon: Icons.warning_amber_outlined, active: Icons.warning_amber_rounded, label: 'URGENT', selected: _tab == 2, badge: urgent, onTap: () => _goTo(2)),
          _NavItem(icon: Icons.person_outline, active: Icons.person, label: 'ME', selected: _tab == 3, onTap: () => _goTo(3)),
        ]),
      )),
    );
  }
}

class _NavItem extends StatelessWidget {
  final IconData icon, active;
  final String label;
  final bool selected;
  final int badge;
  final VoidCallback onTap;
  const _NavItem({required this.icon, required this.active, required this.label, required this.selected, required this.onTap, this.badge = 0});

  @override
  Widget build(BuildContext context) => InkResponse(
        onTap: onTap,
        radius: 36,
        child: SizedBox(
          width: 62,
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            Badge(
              isLabelVisible: badge > 0,
              label: Text('$badge'),
              backgroundColor: FX.high,
              child: AnimatedScale(
                scale: selected ? 1.15 : 1,
                duration: const Duration(milliseconds: 220),
                curve: Curves.easeOutBack,
                child: Icon(selected ? active : icon, color: selected ? FX.hazard : Colors.white60, size: 26),
              ),
            ),
            const SizedBox(height: 2),
            Text(label, style: FX.head(size: 12.5, color: selected ? FX.hazard : Colors.white60, spacing: 1)),
            // a short hazard-yellow underline marks the active tab
            AnimatedContainer(duration: const Duration(milliseconds: 220), height: 3, width: selected ? 22 : 0, margin: const EdgeInsets.only(top: 2), decoration: BoxDecoration(color: FX.hazard, borderRadius: BorderRadius.circular(2))),
          ]),
        ),
      );
}
