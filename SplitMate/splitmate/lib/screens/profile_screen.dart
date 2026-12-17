import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/groups_viewmodel.dart';
import '../widgets/member_avatar.dart';

// Who is logged in, which group is open, and how to switch or log out
class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthViewModel>().user;
    final group = context.watch<GroupsViewModel>().selected;
    if (user == null) return const Scaffold();

    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          Center(
            child: MemberAvatar(
                memberId: user.memberId, name: user.name, radius: 44),
          ),
          const SizedBox(height: 16),
          Text(user.name,
              textAlign: TextAlign.center,
              style:
                  const TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
          Text(user.email,
              textAlign: TextAlign.center,
              style: TextStyle(
                  color: Theme.of(context).colorScheme.onSurfaceVariant)),
          const SizedBox(height: 24),
          if (group != null)
            Card(
              child: ListTile(
                leading: const Icon(Icons.groups),
                title: Text(group.name),
                subtitle: Text(
                    '${group.memberCount} members · code ${group.joinCode}'),
              ),
            ),
          const SizedBox(height: 24),
          OutlinedButton.icon(
            icon: const Icon(Icons.swap_horiz),
            label: const Text('Switch group'),
            onPressed: () {
              // take what we need first, because closing this screen ends
              // its connection to the app
              final groups = context.read<GroupsViewModel>();
              Navigator.pop(context);
              groups.switchGroup();
            },
          ),
          const SizedBox(height: 12),
          FilledButton.icon(
            icon: const Icon(Icons.logout),
            label: const Text('Log out'),
            onPressed: () {
              final auth = context.read<AuthViewModel>();
              Navigator.pop(context);
              auth.logout();
            },
          ),
        ],
      ),
    );
  }
}
