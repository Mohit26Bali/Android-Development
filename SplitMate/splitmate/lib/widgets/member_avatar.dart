import 'package:material_ui/material_ui.dart';

import '../utils/app_colors.dart';

// A circle with the member's initial; each member keeps the same color
class MemberAvatar extends StatelessWidget {
  final int memberId;
  final String name;

  const MemberAvatar({super.key, required this.memberId, required this.name});

  static const _colors = [
    AppColors.softPurple,
    AppColors.mintTint,
    AppColors.softAmber,
    Color(0xFFDBEAFE), // light blue
    Color(0xFFFCE7F3), // light pink
  ];

  @override
  Widget build(BuildContext context) {
    return CircleAvatar(
      backgroundColor: _colors[memberId % _colors.length],
      child: Text(
        name.isEmpty ? '?' : name.substring(0, 1),
        style: const TextStyle(
            color: AppColors.textPrimary, fontWeight: FontWeight.bold),
      ),
    );
  }
}
