import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/dashboard_viewmodel.dart';
import '../viewmodels/groups_viewmodel.dart';
import '../widgets/add_member_dialog.dart';
import '../widgets/home_navigation.dart';
import '../widgets/member_avatar.dart';
import '../widgets/profile_button.dart';

class MembersScreen extends StatelessWidget {
  const MembersScreen({super.key});

  // Asks for an email, then adds that person to the group
  Future<void> _add(BuildContext context) async {
    final data = context.read<DashboardViewModel>();
    final messenger = ScaffoldMessenger.of(context);

    final email = await showDialog<String>(
      context: context,
      builder: (_) => const AddMemberDialog(),
    );
    if (email == null || email.trim().isEmpty) return; // cancelled

    final problem = await data.addMember(email);
    messenger.showSnackBar(
      SnackBar(content: Text(problem ?? 'Member added')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final members = context.watch<DashboardViewModel>().members;
    final me = context.watch<AuthViewModel>().user?.memberId;
    final code = context.watch<GroupsViewModel>().selected?.joinCode ?? '';

    return Scaffold(
      appBar: AppBar(
        leading: const HomeBackButton(),
        title: const Text('Members'),
        actions: const [ProfileButton()],
      ),
      floatingActionButton: FloatingActionButton.extended(
        heroTag: 'add-member', // different from the Add expense button's
        icon: const Icon(Icons.person_add),
        label: const Text('Add member'),
        onPressed: () => _add(context),
      ),
      body: members.isEmpty
          ? const Center(child: Text('No members found'))
          : ListView(
              children: [
                // Share this code, and friends can join the group
                if (code.isNotEmpty)
                  Card(
                    margin: const EdgeInsets.all(16),
                    child: ListTile(
                      leading: const Icon(Icons.vpn_key_outlined),
                      title: const Text('Group code'),
                      subtitle: Text(code,
                          style: const TextStyle(
                              fontSize: 22,
                              fontWeight: FontWeight.bold,
                              letterSpacing: 2)),
                      trailing: IconButton(
                        icon: const Icon(Icons.copy),
                        tooltip: 'Copy code',
                        onPressed: () {
                          Clipboard.setData(ClipboardData(text: code));
                          ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Code copied')));
                        },
                      ),
                    ),
                  ),
                for (final member in members)
                  ListTile(
                    leading:
                        MemberAvatar(memberId: member.id, name: member.name),
                    title: Text(
                        member.id == me ? '${member.name} (You)' : member.name),
                    // ?? gives the text to use when there is no email
                    subtitle: Text(member.email ?? 'No email'),
                  ),
              ],
            ),
    );
  }
}
