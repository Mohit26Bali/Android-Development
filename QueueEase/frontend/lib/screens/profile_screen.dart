import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../utils/app_theme.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/bookings_viewmodel.dart';
import '../viewmodels/explore_viewmodel.dart';
import '../viewmodels/queue_viewmodel.dart';
import '../viewmodels/server_settings_viewmodel.dart';
import 'server_dialog.dart';

/// "Me" tab: who is signed in, simple stats, the server address and sign out.
class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthViewModel>();
    final bookings = context.watch<BookingsViewModel>();
    final explore = context.read<ExploreViewModel>();
    final queue = context.read<QueueViewModel>();
    final server = context.watch<ServerSettingsViewModel>();
    final user = auth.user;
    if (user == null) return const SizedBox.shrink();
    final cs = Theme.of(context).colorScheme;

    final upcoming = bookings.upcoming.length;
    final done = bookings.past.length;
    final cancelled = bookings.cancelled.length;

    Future<void> refreshAll() async {
      await explore.load(silent: true);
      await bookings.load();
      await queue.load();
    }

    return ListView(padding: const EdgeInsets.fromLTRB(22, 18, 22, 130), children: [
      Container(
        padding: const EdgeInsets.all(22),
        decoration: BoxDecoration(
          gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [QE.violet, Color(0xFF4B34D1)]),
          borderRadius: BorderRadius.circular(30),
        ),
        child: Row(children: [
          CircleAvatar(radius: 34, backgroundColor: Colors.white, child: Text(user.initials, style: const TextStyle(fontFamily: QE.display, fontSize: 24, color: QE.violet))),
          const SizedBox(width: 16),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(user.name, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontFamily: QE.display, fontSize: 21, color: Colors.white, height: 1.15)),
              const SizedBox(height: 4),
              Text('+91 ${user.mobile}', style: QE.mono(size: 13, color: Colors.white70)),
            ]),
          ),
        ]),
      ),
      const SizedBox(height: 16),
      Row(children: [
        Expanded(child: _Stat('UPCOMING', upcoming, QE.violet)),
        const SizedBox(width: 10),
        Expanded(child: _Stat('COMPLETED', done, QE.mint)),
        const SizedBox(width: 10),
        Expanded(child: _Stat('CANCELLED', cancelled, QE.coral)),
      ]),
      const SizedBox(height: 22),
      Text('SETTINGS', style: QE.mono(size: 12, color: cs.onSurfaceVariant, spacing: 1.8)),
      const SizedBox(height: 8),
      Card(
        child: Column(children: [
          ListTile(
            leading: Icon(Icons.settings_ethernet, color: cs.primary),
            title: const Text('Server address', style: TextStyle(fontWeight: FontWeight.w800)),
            subtitle: Text(server.baseUrl, style: QE.mono(size: 12, weight: FontWeight.w400)),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => showServerDialog(context, onSaved: explore.load),
          ),
          Divider(height: 1, color: cs.outlineVariant),
          ListTile(
            leading: Icon(Icons.refresh, color: cs.primary),
            title: const Text('Refresh data', style: TextStyle(fontWeight: FontWeight.w800)),
            onTap: () { HapticFeedback.selectionClick(); refreshAll(); },
          ),
        ]),
      ),
      const SizedBox(height: 22),
      OutlinedButton.icon(
        style: OutlinedButton.styleFrom(foregroundColor: QE.danger, side: const BorderSide(color: QE.danger, width: 1.5)),
        onPressed: () { HapticFeedback.mediumImpact(); auth.signOut(); },
        icon: const Icon(Icons.logout),
        label: const Text('SIGN OUT'),
      ),
      const SizedBox(height: 18),
      Center(child: Text('QueueEase 1.0  ·  Photos by Pexels', style: TextStyle(color: cs.onSurfaceVariant, fontSize: 12))),
    ]);
  }
}

class _Stat extends StatelessWidget {
  final String label;
  final int value;
  final Color color;
  const _Stat(this.label, this.value, this.color);
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(vertical: 16),
        decoration: BoxDecoration(color: color.withValues(alpha: .12), borderRadius: BorderRadius.circular(22)),
        child: Column(children: [
          CountUp(value, style: TextStyle(fontFamily: QE.display, fontSize: 30, color: color)),
          const SizedBox(height: 2),
          Text(label, style: QE.mono(size: 9.5, color: color, spacing: 1.2)),
        ]),
      );
}

/// Counts up from 0 when it first appears.
class CountUp extends StatelessWidget {
  final int value;
  final TextStyle style;
  const CountUp(this.value, {super.key, required this.style});
  @override
  Widget build(BuildContext context) => MediaQuery.disableAnimationsOf(context) ? Text('$value', style: style) : TweenAnimationBuilder<int>(
        tween: IntTween(begin: 0, end: value),
        duration: const Duration(milliseconds: 700),
        curve: Curves.easeOutCubic,
        builder: (_, v, _) => Text('$v', style: style),
      );
}
