import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../theme.dart';
import '../utils/format.dart';
import '../viewmodels/account_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/beneficiary_viewmodel.dart';
import '../viewmodels/bill_viewmodel.dart';
import '../viewmodels/goal_viewmodel.dart';
import '../viewmodels/support_viewmodel.dart';
import '../viewmodels/card_viewmodel.dart';
import '../viewmodels/deposit_viewmodel.dart';
import '../viewmodels/insights_viewmodel.dart';
import '../viewmodels/loan_viewmodel.dart';
import '../viewmodels/lock_viewmodel.dart';
import '../widgets/pin_dialogs.dart';
import '../viewmodels/notification_viewmodel.dart';
import '../models/profile.dart';
import '../viewmodels/profile_viewmodel.dart';
import 'change_password_screen.dart';

/// Who the customer is, with edit, change password and log out.
class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) context.read<ProfileViewModel>().load();
    });
  }

  Future<void> _edit() async {
    final profile = context.read<ProfileViewModel>().profile;
    if (profile == null) return;

    final result = await showDialog<(String, String)>(
      context: context,
      builder: (_) => _EditProfileDialog(profile: profile),
    );
    if (result == null || !mounted) return;

    final messenger = ScaffoldMessenger.of(context);
    final auth = context.read<AuthViewModel>();
    final failure = await context.read<ProfileViewModel>().update(
      result.$1,
      result.$2,
    );
    if (failure == null) await auth.reloadSession();
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(failure ?? 'Profile updated')));
  }

  // Turn the app lock on (choose a PIN) or off (type the current PIN)
  Future<void> _toggleLock() async {
    final lock = context.read<LockViewModel>();
    final messenger = ScaffoldMessenger.of(context);

    if (!lock.hasPin) {
      final pin = await showDialog<String>(
        context: context,
        builder: (_) => const SetPinDialog(),
      );
      if (pin == null) return;
      await lock.setPin(pin);
      messenger
        ..hideCurrentSnackBar()
        ..showSnackBar(const SnackBar(content: Text('App lock is on')));
      return;
    }

    final current = await showDialog<String>(
      context: context,
      builder: (_) => const CurrentPinDialog(),
    );
    if (current == null) return;
    final ok = await lock.removePin(current);
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(content: Text(ok ? 'App lock is off' : 'Wrong PIN')),
      );
  }

  Future<void> _logout() async {
    final sure = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Log out?'),
        content: const Text('You will need your password to sign in again.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Log out'),
          ),
        ],
      ),
    );
    if (sure != true || !mounted) return;

    // The profile is a pushed screen now: close it so the login screen shows
    Navigator.of(context).popUntil((route) => route.isFirst);
    context.read<AccountViewModel>().clear();
    context.read<ProfileViewModel>().clear();
    context.read<BeneficiaryViewModel>().clear();
    context.read<CardViewModel>().clear();
    context.read<NotificationViewModel>().clear();
    context.read<InsightsViewModel>().clear();
    context.read<DepositViewModel>().clear();
    context.read<LoanViewModel>().clear();
    context.read<BillViewModel>().clear();
    context.read<GoalViewModel>().clear();
    context.read<SupportViewModel>().clear();
    context.read<LockViewModel>().reset();
    await context.read<AuthViewModel>().logout();
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<ProfileViewModel>();
    final user = context.watch<AuthViewModel>().user;
    final profile = vm.profile;
    final name = profile?.name ?? user?.name ?? '';

    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Center(
            child: CircleAvatar(
              radius: 44,
              backgroundColor: AppColors.gold,
              child: Text(
                initials(name),
                style: const TextStyle(
                  fontSize: 32,
                  fontWeight: FontWeight.bold,
                  color: AppColors.navy,
                ),
              ),
            ),
          ),
          const SizedBox(height: 12),
          Text(
            name,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
          ),
          Text(
            profile?.email ?? user?.email ?? '',
            textAlign: TextAlign.center,
            style: const TextStyle(color: Colors.white70),
          ),
          const SizedBox(height: 24),
          if (vm.isLoading) const Center(child: CircularProgressIndicator()),
          if (vm.error != null) ...[
            Text(vm.error!, textAlign: TextAlign.center),
            TextButton(onPressed: vm.load, child: const Text('Retry')),
          ],
          if (profile != null)
            Card(
              child: Column(
                children: [
                  ListTile(
                    leading: const Icon(Icons.phone_outlined),
                    title: const Text('Phone'),
                    subtitle: Text(
                      profile.phone.isEmpty ? 'Not added' : profile.phone,
                    ),
                  ),
                  ListTile(
                    leading: const Icon(Icons.event_outlined),
                    title: const Text('Customer since'),
                    subtitle: Text(
                      profile.memberSince == null
                          ? 'Before sign-up was added'
                          : formatDate(profile.memberSince!),
                    ),
                  ),
                ],
              ),
            ),
          const SizedBox(height: 12),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.edit_outlined),
                  title: const Text('Edit profile'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: profile == null ? null : _edit,
                ),
                SwitchListTile(
                  secondary: const Icon(Icons.pin_outlined),
                  title: const Text('App lock'),
                  subtitle: const Text('Ask for a PIN when you come back to the app'),
                  value: context.watch<LockViewModel>().hasPin,
                  onChanged: (_) => _toggleLock(),
                ),
                ListTile(
                  leading: const Icon(Icons.lock_reset),
                  title: const Text('Change password'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => const ChangePasswordScreen(),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: ListTile(
              leading: const Icon(Icons.logout, color: Colors.redAccent),
              title: const Text(
                'Log out',
                style: TextStyle(color: Colors.redAccent),
              ),
              onTap: _logout,
            ),
          ),
        ],
      ),
    );
  }
}

/// The edit form. It owns its text controllers, so they are disposed only
/// after the dialog has fully closed.
class _EditProfileDialog extends StatefulWidget {
  final Profile profile;

  const _EditProfileDialog({required this.profile});

  @override
  State<_EditProfileDialog> createState() => _EditProfileDialogState();
}

class _EditProfileDialogState extends State<_EditProfileDialog> {
  final _formKey = GlobalKey<FormState>();
  late final _name = TextEditingController(text: widget.profile.name);
  late final _phone = TextEditingController(text: widget.profile.phone);

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Edit profile'),
      content: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextFormField(
              controller: _name,
              decoration: const InputDecoration(labelText: 'Full name'),
              validator: (v) => v == null || v.trim().length < 2
                  ? 'Enter your full name'
                  : null,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _phone,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(labelText: 'Phone'),
              validator: (v) {
                final text = v?.trim() ?? '';
                if (text.isEmpty) return null;
                return RegExp(r'^\+?[0-9]{7,15}$').hasMatch(text)
                    ? null
                    : 'Use 7 to 15 digits';
              },
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: () {
            if (_formKey.currentState!.validate()) {
              Navigator.pop(context, (_name.text.trim(), _phone.text.trim()));
            }
          },
          child: const Text('Save'),
        ),
      ],
    );
  }
}
