import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../utils/app_theme.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/home_viewmodel.dart';
import '../viewmodels/household_viewmodel.dart';
import '../viewmodels/server_settings_viewmodel.dart';
import '../widgets/common.dart';
import 'server_dialog.dart';

/// "Me": your card and stats, switching to another family member (back to the picker), the server address and sign out.
class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthViewModel>();
    final household = context.watch<HouseholdViewModel>();
    final home = context.read<HomeViewModel>();
    final server = context.watch<ServerSettingsViewModel>();
    final me = auth.me;
    if (me == null) return const SizedBox.shrink();
    final cs = Theme.of(context).colorScheme;
    final stats = household.memberById(me.id);

    return ListView(padding: const EdgeInsets.fromLTRB(20, 8, 20, 120), children: [
      Container(
        padding: const EdgeInsets.all(22),
        decoration: BoxDecoration(
          gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [CC.hex(me.color).withValues(alpha: .9), CC.hex(me.color).withValues(alpha: .55)]),
          borderRadius: BorderRadius.circular(34),
        ),
        child: Column(children: [
          Avatar.profile(me, size: 96, ring: true),
          const SizedBox(height: 10),
          Text(me.name, textAlign: TextAlign.center, style: CC.head(size: 30, color: CC.plum)),
          const SizedBox(height: 4),
          Container(padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4), decoration: BoxDecoration(color: Colors.white.withValues(alpha: .55), borderRadius: BorderRadius.circular(14)), child: Text(me.adult ? '${me.roleLabel} · grown-up' : me.roleLabel, style: const TextStyle(color: CC.plum, fontWeight: FontWeight.w900))),
        ]),
      ),
      const SizedBox(height: 14),
      if (stats != null)
        Row(children: [
          Expanded(child: _Stat('⭐', 'All-time points', stats.totalPoints, CC.butter)),
          const SizedBox(width: 10),
          Expanded(child: _Stat('🔥', 'Day streak', stats.streak, CC.coral)),
          const SizedBox(width: 10),
          Expanded(child: _Stat('✅', 'Done this week', stats.completedThisWeek, CC.sage)),
        ]),
      const SizedBox(height: 18),
      FilledButton.icon(
        onPressed: () { HapticFeedback.mediumImpact(); auth.signOut(); },
        icon: const Icon(Icons.swap_horiz_rounded),
        label: const Text('Switch family member'),
      ),
      const SizedBox(height: 8),
      Text('Everyone keeps their own PIN. You can switch any time.', textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant, fontSize: 12.5, fontWeight: FontWeight.w600)),
      const SizedBox(height: 18),
      Card(
        child: Column(children: [
          ListTile(
            leading: const Icon(Icons.settings_ethernet),
            title: const Text('Server address', style: TextStyle(fontWeight: FontWeight.w800)),
            subtitle: Text(server.baseUrl),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => showServerDialog(context, onSaved: home.load),
          ),
          Divider(height: 1, color: cs.outlineVariant),
          ListTile(
            leading: const Icon(Icons.refresh),
            title: const Text('Refresh data', style: TextStyle(fontWeight: FontWeight.w800)),
            onTap: () { HapticFeedback.selectionClick(); home.load(); },
          ),
        ]),
      ),
      const SizedBox(height: 16),
      Center(child: Text('CareCircle 1.0  ·  Photos by Pexels', style: TextStyle(color: cs.onSurfaceVariant, fontSize: 12))),
    ]);
  }
}

class _Stat extends StatelessWidget {
  final String emoji, label;
  final int value;
  final Color color;
  const _Stat(this.emoji, this.label, this.value, this.color);
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(vertical: 14),
        decoration: BoxDecoration(color: color.withValues(alpha: .2), borderRadius: BorderRadius.circular(24)),
        child: Column(children: [
          Text(emoji, style: const TextStyle(fontSize: 24)),
          CountUp(value, style: CC.head(size: 30, color: Theme.of(context).colorScheme.onSurface)),
          Text(label, textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.w800, fontSize: 11.5, color: Theme.of(context).colorScheme.onSurfaceVariant)),
        ]),
      );
}
