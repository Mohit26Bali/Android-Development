import 'package:material_ui/material_ui.dart';

/// The colours taken from the Avenir logo, used by every screen.
class AppColors {
  static const navy = Color(0xFF010C29);
  static const card = Color(0xFF0B1A42);
  static const gold = Color(0xFFE5C07B);
  static const blue = Color(0xFF4DA3FF);
}

final ThemeData appTheme = ThemeData(
  useMaterial3: true,
  colorScheme: ColorScheme.fromSeed(
    seedColor: AppColors.gold,
    brightness: Brightness.dark,
  ).copyWith(primary: AppColors.gold, surface: AppColors.navy),
  scaffoldBackgroundColor: AppColors.navy,
  appBarTheme: const AppBarTheme(
    backgroundColor: AppColors.navy,
    foregroundColor: AppColors.gold,
  ),
  // Every card gets rounded corners and a fine gold edge
  cardTheme: CardThemeData(
    color: AppColors.card,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(16),
      side: BorderSide(color: AppColors.gold.withValues(alpha: 0.25)),
    ),
  ),
  inputDecorationTheme: InputDecorationTheme(
    filled: true,
    fillColor: AppColors.card.withValues(alpha: 0.6),
  ),
);
