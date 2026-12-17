import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/groups_viewmodel.dart';
import '../widgets/empty_state.dart';
import '../widgets/error_retry.dart';

// The groups you are in. Open one, create one, or join with a code.
class GroupsScreen extends StatefulWidget {
  const GroupsScreen({super.key});

  @override
  State<GroupsScreen> createState() => _GroupsScreenState();
}

class _GroupsScreenState extends State<GroupsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<GroupsViewModel>().load();
    });
  }

  // A small popup with one text field. Returns the text, or null if cancelled.
  Future<String?> _ask(String title, String label, {bool upper = false}) {
    final controller = TextEditingController();

    return showDialog<String>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(title),
        content: TextField(
          controller: controller,
          autofocus: true,
          textCapitalization:
              upper ? TextCapitalization.characters : TextCapitalization.words,
          decoration: InputDecoration(labelText: label),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, controller.text),
            child: const Text('Continue'),
          ),
        ],
      ),
    );
  }

  Future<void> _create() async {
    final groups = context.read<GroupsViewModel>();
    final messenger = ScaffoldMessenger.of(context);

    final name = await _ask('New group', 'Group name');
    if (name == null || name.trim().isEmpty) return;

    final problem = await groups.create(name);
    if (problem != null) {
      messenger.showSnackBar(SnackBar(content: Text(problem)));
    }
  }

  Future<void> _join() async {
    final groups = context.read<GroupsViewModel>();
    final messenger = ScaffoldMessenger.of(context);

    final code = await _ask('Join a group', 'Group code', upper: true);
    if (code == null || code.trim().isEmpty) return;

    final problem = await groups.join(code);
    if (problem != null) {
      messenger.showSnackBar(SnackBar(content: Text(problem)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final groups = context.watch<GroupsViewModel>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Your groups'),
        actions: [
          IconButton(
            icon: const Icon(Icons.logout),
            tooltip: 'Log out',
            onPressed: context.read<AuthViewModel>().logout,
          ),
        ],
      ),
      body: _body(groups),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: groups.working ? null : _join,
                  icon: const Icon(Icons.group_add_outlined),
                  label: const Text('Join with code'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: FilledButton.icon(
                  onPressed: groups.working ? null : _create,
                  icon: const Icon(Icons.add),
                  label: const Text('New group'),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _body(GroupsViewModel groups) {
    if (groups.loading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (groups.error != null) {
      return ErrorRetry(message: groups.error!, onRetry: groups.load);
    }
    if (groups.groups.isEmpty) {
      return const Center(
        child: EmptyState(
          title: 'No groups yet',
          hint: 'Create one, or join a friend\'s with their code.',
        ),
      );
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        for (final group in groups.groups)
          Card(
            child: ListTile(
              leading: const Icon(Icons.groups),
              title: Text(group.name),
              subtitle: Text('${group.memberCount} members · code ${group.joinCode}'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => groups.open(group),
            ),
          ),
      ],
    );
  }
}
