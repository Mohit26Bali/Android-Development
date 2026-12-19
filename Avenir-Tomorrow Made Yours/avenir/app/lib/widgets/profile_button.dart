import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../screens/profile_screen.dart';
import '../theme.dart';
import '../utils/format.dart';
import '../viewmodels/auth_viewmodel.dart';

/// A round avatar with the customer's initials, for the top bar.
/// Tapping it opens the profile.
class ProfileButton extends StatelessWidget {
  const ProfileButton({super.key});

  @override
  Widget build(BuildContext context) {
    final name = context.watch<AuthViewModel>().user?.name ?? '';

    return IconButton(
      tooltip: 'Profile',
      onPressed: () => Navigator.of(context).push(
        MaterialPageRoute(builder: (_) => const ProfileScreen()),
      ),
      icon: CircleAvatar(
        radius: 15,
        backgroundColor: AppColors.gold,
        child: Text(
          initials(name),
          style: const TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.bold,
            color: AppColors.navy,
          ),
        ),
      ),
    );
  }
}
