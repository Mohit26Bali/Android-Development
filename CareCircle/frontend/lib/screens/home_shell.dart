import '../widgets/system_ui.dart';
import '../widgets/press_scale.dart';
import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../utils/app_theme.dart';
import '../utils/format.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/home_viewmodel.dart';
import '../widgets/common.dart';
import 'board_screen.dart';
import 'create_task_screen.dart';
import 'family_screen.dart';
import 'profile_screen.dart';
import 'server_dialog.dart';
import 'today_screen.dart';

/// Other screens can ask the shell to switch tabs: 0 Today, 1 Board, 2 Family, 3 Me.
final tabRequest = ValueNotifier<int?>(null);

/// The signed-in app. Navigation is a row of friendly PILL tabs under the header (Today / Board / Family / Me) and a big
/// "New task" button: a layout of its own, unlike the bottom bars used in the other apps.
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
    // Other family members complete tasks too: refresh quietly every 20 seconds so everyone sees the same board.
    _poll = Timer.periodic(const Duration(seconds: 20), (_) => context.read<HomeViewModel>().load(silent: true));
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
    final home = context.watch<HomeViewModel>();
    final me = context.watch<AuthViewModel>().me!;
    final cs = Theme.of(context).colorScheme;
    final pages = [const TodayScreen(), const BoardScreen(), const FamilyScreen(), const ProfileScreen()];

    return Scaffold(
      floatingActionButton: _tab <= 1
          ? FloatingActionButton.extended(
              heroTag: 'new-task',
              backgroundColor: CC.coral,
              foregroundColor: Colors.white,
              elevation: 6,
              onPressed: () {
                HapticFeedback.mediumImpact();
                Navigator.push(context, MaterialPageRoute(fullscreenDialog: true, builder: (_) => const CreateTaskScreen()));
              },
              icon: const Icon(Icons.add_rounded, size: 28),
              label: Text('New task', style: CC.head(size: 18, color: Colors.white)),
            )
          : null,
      body: SafeArea(
        child: Column(children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 10, 20, 6),
            child: Row(children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('${greeting()},', style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w700)),
                  Text('${me.firstName} ${me.avatarEmoji}', style: CC.head(size: 30, color: cs.onSurface)),
                ]),
              ),
              Text(fmtToday(), style: CC.head(size: 15, color: cs.onSurfaceVariant)),
              const SizedBox(width: 10),
              PressScale(label: 'My profile', onTap: () => _goTo(3), child: Avatar.profile(me, size: 44, ring: _tab == 3)),
            ]),
          ),
          // Pill tabs.
          TextScaleCap(child: SizedBox(
            height: 54,
            child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.fromLTRB(20, 6, 20, 6), children: [
              for (final (i, emoji, label) in [(0, '🏠', 'Today'), (1, '📋', 'Board'), (2, '🏆', 'Family'), (3, '😊', 'Me')])
                _Pill(emoji: emoji, label: label, selected: _tab == i, badge: i == 0 ? home.overdueBadge : 0, onTap: () => _goTo(i)),
            ]),
          )),
          Expanded(
            child: home.showSkeleton
                ? const SkeletonList()
                : home.fullScreenError
                    // Nothing cached and the server is unreachable: full-screen retry.
                    ? ErrorView(message: home.error!.message, isNetwork: home.error!.isNetwork, onRetry: home.load, onSettings: () => showServerDialog(context, onSaved: home.load))
                    : Column(children: [
                        if (home.error != null)
                          Material(
                            color: CC.alarm,
                            child: InkWell(
                              onTap: home.load,
                              child: Padding(
                                padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 8),
                                child: Row(children: [
                                  const Icon(Icons.wifi_off, color: Colors.white, size: 18),
                                  const SizedBox(width: 10),
                                  Expanded(child: Text('${home.error!.message}  Tap to retry.', maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 12.5))),
                                ]),
                              ),
                            ),
                          ),
                        Expanded(child: AnimatedSwitcher(duration: const Duration(milliseconds: 260), child: KeyedSubtree(key: ValueKey(_tab), child: pages[_tab]))),
                      ]),
          ),
        ]),
      ),
    );
  }
}

class _Pill extends StatelessWidget {
  final String emoji, label;
  final bool selected;
  final int badge;
  final VoidCallback onTap;
  const _Pill({required this.emoji, required this.label, required this.selected, required this.onTap, this.badge = 0});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return PressScale(
      selected: selected,
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 260),
        curve: Curves.easeOutCubic,
        margin: const EdgeInsets.only(right: 8),
        padding: const EdgeInsets.symmetric(horizontal: 16),
        decoration: BoxDecoration(
          color: selected ? CC.coral : cs.surfaceContainerLow,
          borderRadius: BorderRadius.circular(26),
          border: Border.all(color: selected ? CC.coral : cs.outlineVariant, width: 2),
          boxShadow: selected ? [BoxShadow(color: CC.coral.withValues(alpha: .4), blurRadius: 14, offset: const Offset(0, 6))] : null,
        ),
        child: Row(children: [
          Text(emoji, style: const TextStyle(fontSize: 20)),
          const SizedBox(width: 7),
          Text(label, style: CC.head(size: 17, color: selected ? Colors.white : cs.onSurface)),
          if (badge > 0) ...[
            const SizedBox(width: 7),
            Container(padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 1), decoration: BoxDecoration(color: selected ? Colors.white : CC.alarm, borderRadius: BorderRadius.circular(10)), child: Text('$badge', style: TextStyle(color: selected ? CC.coral : Colors.white, fontWeight: FontWeight.w900, fontSize: 12))),
          ],
        ]),
      ),
    );
  }
}
