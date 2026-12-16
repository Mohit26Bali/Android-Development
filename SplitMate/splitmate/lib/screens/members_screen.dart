import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../viewmodels/dashboard_viewmodel.dart';
import '../widgets/member_avatar.dart';

class MembersScreen extends StatelessWidget {
  const MembersScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final members = context.watch<DashboardViewModel>().members;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Members'),
      ),
      body: members.isEmpty
          ? const Center(child: Text('No members found'))
          : ListView(
              children: [
                for (final member in members)
                  ListTile(
                    leading:
                        MemberAvatar(memberId: member.id, name: member.name),
                    title: Text(member.name),
                    // ?? gives the text to use when there is no email
                    subtitle: Text(member.email ?? 'No email'),
                  ),
              ],
            ),
    );
  }
}
