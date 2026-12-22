import '../widgets/press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/auth_user.dart';
import '../utils/app_theme.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/requests_viewmodel.dart';
import '../viewmodels/server_settings_viewmodel.dart';
import '../widgets/common.dart';
import 'server_dialog.dart';

/// "Me" tab: identity, the DEMO ROLE SWITCH (for accounts that hold both roles), stats, server address and sign out.
class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  Future<void> _switch(BuildContext context, UserRole target) async {
    final messenger = ScaffoldMessenger.of(context);
    HapticFeedback.heavyImpact();
    final error = await context.read<AuthViewModel>().switchRole(target);
    if (error != null) messenger.showSnackBar(SnackBar(content: Text(error))); // 403 if the account lacks that role
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthViewModel>();
    final state = context.watch<RequestsViewModel>();
    final server = context.watch<ServerSettingsViewModel>();
    final user = auth.user;
    if (user == null) return const SizedBox.shrink();
    final cs = Theme.of(context).colorScheme;
    final s = state.overview;

    return ListView(padding: const EdgeInsets.fromLTRB(20, 10, 20, 130), children: [
      const HazardStripe(height: 8),
      const SizedBox(height: 14),
      Container(
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(color: FX.graphite, borderRadius: BorderRadius.circular(22), border: Border.all(color: FX.steelHi, width: 1.5)),
        child: Row(children: [
          CircleAvatar(radius: 34, backgroundColor: FX.hazard, child: Text(user.initials, style: FX.head(size: 30, color: FX.graphite, spacing: 0))),
          const SizedBox(width: 16),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(user.name.toUpperCase(), maxLines: 2, overflow: TextOverflow.ellipsis, style: FX.head(size: 28, color: Colors.white, spacing: .6)),
              Text(user.email, maxLines: 1, overflow: TextOverflow.ellipsis, style: FX.mono(size: 12, color: Colors.white70, weight: FontWeight.w400)),
              const SizedBox(height: 6),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                decoration: BoxDecoration(color: FX.hazard, borderRadius: BorderRadius.circular(8)),
                child: Text(user.isTechnician ? 'TECHNICIAN · ${user.flat}' : 'RESIDENT · ${user.flat}', style: FX.head(size: 14, color: FX.graphite, spacing: .8)),
              ),
            ]),
          ),
        ]),
      ),
      const SizedBox(height: 16),
      if (s != null)
        Row(children: [
          Expanded(child: _Stat(user.isTechnician ? 'IN QUEUE' : 'OPEN', s.open + s.inProgress + s.onHold, FX.open)),
          const SizedBox(width: 10),
          Expanded(child: _Stat(user.isTechnician ? 'DONE / 7 DAYS' : 'RESOLVED', user.isTechnician ? s.resolvedThisWeek : s.resolved, FX.resolved)),
          const SizedBox(width: 10),
          Expanded(child: _Stat('TOTAL', s.total, FX.inProgress)),
        ]),
      const SizedBox(height: 22),
      Text('ROLE', style: FX.head(size: 22, color: cs.onSurface)),
      const SizedBox(height: 8),
      if (user.canSwitch)
        _RoleSwitch(current: user.role, onSelect: (r) => _switch(context, r))
      else
        Card(child: Padding(padding: const EdgeInsets.all(16), child: Row(children: [Icon(Icons.lock_outline, color: cs.onSurfaceVariant), const SizedBox(width: 12), Expanded(child: Text('Your account acts as a ${user.isTechnician ? 'technician' : 'resident'}. Only demo accounts can switch roles.', style: TextStyle(color: cs.onSurfaceVariant, height: 1.4)))]))),
      const SizedBox(height: 22),
      Text('SETTINGS', style: FX.head(size: 22, color: cs.onSurface)),
      const SizedBox(height: 8),
      Card(
        child: Column(children: [
          ListTile(
            leading: const Icon(Icons.settings_ethernet),
            title: const Text('Server address', style: TextStyle(fontWeight: FontWeight.w800)),
            subtitle: Text(server.baseUrl, style: FX.mono(size: 12, weight: FontWeight.w400)),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => showServerDialog(context, onSaved: state.load),
          ),
          Divider(height: 1, color: cs.outlineVariant),
          ListTile(
            leading: const Icon(Icons.refresh),
            title: const Text('Refresh data', style: TextStyle(fontWeight: FontWeight.w800)),
            onTap: () { HapticFeedback.selectionClick(); state.load(silent: true); },
          ),
        ]),
      ),
      const SizedBox(height: 20),
      OutlinedButton.icon(
        style: OutlinedButton.styleFrom(foregroundColor: FX.high, side: const BorderSide(color: FX.high, width: 1.8)),
        onPressed: () { HapticFeedback.mediumImpact(); auth.signOut(); },
        icon: const Icon(Icons.logout),
        label: const Text('SIGN OUT'),
      ),
      const SizedBox(height: 16),
      Center(child: Text('FixIt 1.0  ·  Photos by Pexels', style: TextStyle(color: cs.onSurfaceVariant, fontSize: 12))),
    ]);
  }
}

/// Two big buttons. Tapping the other role asks the server for a new token, then the whole app re-themes under a
/// hazard-stripe wipe (see main.dart).
class _RoleSwitch extends StatelessWidget {
  final UserRole current;
  final void Function(UserRole) onSelect;
  const _RoleSwitch({required this.current, required this.onSelect});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Column(children: [
      Container(
        height: 76,
        padding: const EdgeInsets.all(5),
        decoration: BoxDecoration(color: cs.surfaceContainerHigh, borderRadius: BorderRadius.circular(20)),
        child: Stack(children: [
          AnimatedAlign(
            duration: const Duration(milliseconds: 320),
            curve: Curves.easeOutBack,
            alignment: current == UserRole.resident ? Alignment.centerLeft : Alignment.centerRight,
            child: FractionallySizedBox(widthFactor: .5, child: Container(decoration: BoxDecoration(color: FX.hazard, borderRadius: BorderRadius.circular(15)))),
          ),
          Row(children: [
            for (final (r, icon, label) in [(UserRole.resident, Icons.home_work_outlined, 'RESIDENT'), (UserRole.technician, Icons.engineering, 'TECHNICIAN')])
              Expanded(
                child: PressScale(
                  behavior: HitTestBehavior.opaque,
                  onTap: () => onSelect(r),
                  child: Center(
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      Icon(icon, size: 26, color: current == r ? FX.graphite : cs.onSurface),
                      const SizedBox(width: 8),
                      Text(label, style: FX.head(size: 22, color: current == r ? FX.graphite : cs.onSurface, spacing: 1)),
                    ]),
                  ),
                ),
              ),
          ]),
        ]),
      ),
      const SizedBox(height: 10),
      Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Icon(Icons.info_outline, size: 17, color: cs.onSurfaceVariant),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            current == UserRole.resident
                ? 'Resident: report problems and track only YOUR requests (light mode). Switch to technician to work the whole queue.'
                : 'Technician: see every request and update its status (dark mode). Switch to resident to report problems. The server checks your account really holds the role.',
            style: TextStyle(color: cs.onSurfaceVariant, fontSize: 13, height: 1.4),
          ),
        ),
      ]),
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
        padding: const EdgeInsets.symmetric(vertical: 14),
        decoration: BoxDecoration(color: color.withValues(alpha: .14), borderRadius: BorderRadius.circular(16)),
        child: Column(children: [
          CountUp(value, style: FX.head(size: 38, color: color, spacing: 0)),
          Text(label, style: FX.mono(size: 9.5, color: color, spacing: .6)),
        ]),
      );
}
