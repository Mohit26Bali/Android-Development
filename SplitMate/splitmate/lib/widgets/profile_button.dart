import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../screens/profile_screen.dart';
import '../viewmodels/auth_viewmodel.dart';
import 'member_avatar.dart';

// Your avatar in the top bar of every main screen. Tap it to see who you are.
class ProfileButton extends StatelessWidget {
  const ProfileButton({super.key});

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthViewModel>().user;
    if (user == null) return const SizedBox.shrink();

    return IconButton(
      tooltip: 'Profile',
      icon: MemberAvatar(memberId: user.memberId, name: user.name, radius: 14),
      onPressed: () => Navigator.push(
        context,
        MaterialPageRoute(builder: (_) => const ProfileScreen()),
      ),
    );
  }
}
