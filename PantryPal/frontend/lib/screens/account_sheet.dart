import '../widgets/press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/pantry_viewmodel.dart';
import '../viewmodels/server_settings_viewmodel.dart';
import 'server_dialog.dart';

/// Initials avatar used in the dashboard header; tapping it opens the account sheet.
class AccountButton extends StatelessWidget {
  const AccountButton({super.key});
  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthViewModel>().user;
    if (user == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: PressScale(
        onTap: () => showAccountSheet(context),
        child: CircleAvatar(
          radius: 18,
          backgroundColor: Colors.white.withValues(alpha: .9),
          child: Text(user.initials, style: TextStyle(color: Theme.of(context).colorScheme.primary, fontWeight: FontWeight.w800, fontSize: 13)),
        ),
      ),
    );
  }
}

Future<void> showAccountSheet(BuildContext context) {
  final auth = context.read<AuthViewModel>();
  final pantry = context.read<PantryViewModel>();
  final server = context.read<ServerSettingsViewModel>();
  final user = auth.user!;
  final cs = Theme.of(context).colorScheme;
  return showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    builder: (ctx) => Padding(
      padding: const EdgeInsets.fromLTRB(24, 0, 24, 28),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        CircleAvatar(radius: 36, backgroundColor: cs.primaryContainer, child: Text(user.initials, style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800, color: cs.onPrimaryContainer))),
        const SizedBox(height: 12),
        Text(user.name, style: Theme.of(ctx).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
        Text(user.email, style: TextStyle(color: cs.onSurfaceVariant)),
        const SizedBox(height: 20),
        ListTile(
          leading: const Icon(Icons.settings_ethernet),
          title: const Text('Server address'),
          subtitle: Text(server.baseUrl),
          onTap: () {
            Navigator.pop(ctx);
            showServerDialog(context, onSaved: pantry.load);
          },
        ),
        const SizedBox(height: 8),
        OutlinedButton.icon(
          style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(52), foregroundColor: cs.error),
          icon: const Icon(Icons.logout),
          label: const Text('Sign out'),
          onPressed: () {
            HapticFeedback.mediumImpact();
            Navigator.pop(ctx);
            auth.signOut();
          },
        ),
      ]),
    ),
  );
}
