import 'package:material_ui/material_ui.dart';

/// CareCircle's identity: a warm, playful "family fridge" look. Cream paper and deep aubergine text, with coral as the action
/// colour and sage / sky / butter / lilac / rose as friendly accents. Headings and buttons use the rounded Sniglet face,
/// cards look like stickers (big radius, soft shadow) and every member has an emoji avatar in their own colour.
class CC {
  static const cream = Color(0xFFFFF7EF);
  static const creamDeep = Color(0xFFFBEBDC);
  static const paper = Color(0xFFFFFFFF);
  static const plum = Color(0xFF3B2B45); // text on light, background on dark
  static const plumSoft = Color(0xFF7A6A86);
  static const night = Color(0xFF21182A);
  static const nightCard = Color(0xFF2E2339);

  static const coral = Color(0xFFFF6F61); // primary action
  static const coralDeep = Color(0xFFE5564A);
  static const sage = Color(0xFF6CC5A0); // done / success
  static const sky = Color(0xFF6AB7F2);
  static const butter = Color(0xFFFFCF5C);
  static const lilac = Color(0xFFB79CED);
  static const rose = Color(0xFFF58FB0);
  static const alarm = Color(0xFFE5564A); // overdue

  static const display = 'Sniglet';

  /// Rounded display style used for headings, big numbers and buttons.
  static TextStyle head({double size = 24, Color? color, double spacing = 0}) =>
      TextStyle(fontFamily: display, fontWeight: FontWeight.w800, fontSize: size, color: color, letterSpacing: spacing, height: 1.1);

  /// Parses "#RRGGBB" from the API into a Color.
  static Color hex(String s) => Color(int.parse('FF${s.replaceFirst('#', '')}', radix: 16));

  static ThemeData build(Brightness b) {
    final dark = b == Brightness.dark;
    final scheme = ColorScheme(
      brightness: b,
      primary: coral,
      onPrimary: Colors.white,
      primaryContainer: dark ? const Color(0xFF5A2E2A) : const Color(0xFFFFE0DA),
      onPrimaryContainer: dark ? Colors.white : const Color(0xFF6B1F17),
      secondary: sage,
      onSecondary: plum,
      secondaryContainer: dark ? const Color(0xFF1F4638) : const Color(0xFFD6F2E5),
      onSecondaryContainer: dark ? Colors.white : const Color(0xFF14412F),
      tertiary: sky,
      onTertiary: plum,
      error: alarm,
      onError: Colors.white,
      surface: dark ? night : cream,
      onSurface: dark ? const Color(0xFFFFF1E4) : plum,
      onSurfaceVariant: dark ? const Color(0xFFC3B4CE) : plumSoft,
      surfaceContainerLowest: dark ? night : paper,
      surfaceContainerLow: dark ? nightCard : paper,
      surfaceContainer: dark ? nightCard : const Color(0xFFFFF1E2),
      surfaceContainerHigh: dark ? const Color(0xFF3A2D47) : creamDeep,
      surfaceContainerHighest: dark ? const Color(0xFF45365A) : const Color(0xFFF6DFC8),
      outline: dark ? const Color(0xFF8A779A) : const Color(0xFFB7A8C0),
      outlineVariant: dark ? const Color(0xFF45365A) : const Color(0xFFF0DEC9),
    );

    final base = ThemeData(brightness: b, useMaterial3: true, colorScheme: scheme, scaffoldBackgroundColor: scheme.surface);
    final text = base.textTheme.apply(bodyColor: scheme.onSurface, displayColor: scheme.onSurface);
    TextStyle? h(TextStyle? s) => s?.copyWith(fontFamily: display, fontWeight: FontWeight.w800);

    return base.copyWith(
      textTheme: text.copyWith(
        displayLarge: h(text.displayLarge), displayMedium: h(text.displayMedium), displaySmall: h(text.displaySmall),
        headlineLarge: h(text.headlineLarge), headlineMedium: h(text.headlineMedium), headlineSmall: h(text.headlineSmall),
        titleLarge: h(text.titleLarge),
        titleMedium: text.titleMedium?.copyWith(fontWeight: FontWeight.w700),
        labelLarge: text.labelLarge?.copyWith(fontFamily: display, fontWeight: FontWeight.w800, fontSize: 17),
      ),
      appBarTheme: AppBarTheme(backgroundColor: Colors.transparent, elevation: 0, scrolledUnderElevation: 0, foregroundColor: scheme.onSurface, titleTextStyle: head(size: 22, color: scheme.onSurface)),
      cardTheme: CardThemeData(
        elevation: 0,
        margin: EdgeInsets.zero,
        color: scheme.surfaceContainerLow,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(26), side: BorderSide(color: scheme.outlineVariant, width: 1.5)),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: coral,
          foregroundColor: Colors.white,
          disabledBackgroundColor: coral.withValues(alpha: .35),
          minimumSize: const Size.fromHeight(58),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          textStyle: const TextStyle(fontFamily: display, fontWeight: FontWeight.w800, fontSize: 18),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: scheme.onSurface,
          minimumSize: const Size.fromHeight(54),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          side: BorderSide(color: scheme.outline, width: 1.8),
          textStyle: const TextStyle(fontFamily: display, fontWeight: FontWeight.w800, fontSize: 16),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: dark ? nightCard : Colors.white,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(20), borderSide: BorderSide(color: scheme.outlineVariant, width: 1.5)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(20), borderSide: BorderSide(color: scheme.outlineVariant, width: 1.5)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(20), borderSide: const BorderSide(color: coral, width: 2.5)),
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: dark ? cream : plum,
        contentTextStyle: TextStyle(color: dark ? plum : cream, fontWeight: FontWeight.w700),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      ),
      dialogTheme: DialogThemeData(backgroundColor: scheme.surfaceContainerLow, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(30))),
      bottomSheetTheme: BottomSheetThemeData(backgroundColor: scheme.surfaceContainerLow, showDragHandle: true, shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(34)))),
    );
  }
}
