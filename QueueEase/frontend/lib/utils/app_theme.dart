import 'package:material_ui/material_ui.dart';

/// QueueEase's identity: an INK-NAVY + CREAM "ticket" palette with electric violet and coral accents,
/// heavy ArchivoBlack headings and SpaceMono for numbers. Deliberately unlike the other apps in this series.
class QE {
  static const ink = Color(0xFF12112B); // near-black navy: dark mode background, text on paper
  static const inkSoft = Color(0xFF1E1D40);
  static const inkCard = Color(0xFF262552);
  static const violet = Color(0xFF6C4DFF); // primary actions
  static const violetLight = Color(0xFF8F7BFF);
  static const coral = Color(0xFFFF6B4A); // urgency / "take a token" / your turn
  static const mint = Color(0xFF1FD1A5); // success / available
  static const amber = Color(0xFFFFB84D);
  static const cream = Color(0xFFFFF7EA); // light background and ticket paper
  static const paper = Color(0xFFFFFCF5);
  static const line = Color(0xFFEADFC8); // hairlines on cream
  static const danger = Color(0xFFD93A3A);

  /// Heavy display face (headlines, big numerals).
  static const display = 'ArchivoBlack';

  /// Monospace for times, references and token numbers: it reads like printed ticket text.
  static TextStyle mono({double size = 14, Color? color, FontWeight weight = FontWeight.w700, double? spacing}) =>
      TextStyle(fontFamily: 'SpaceMono', fontSize: size, color: color, fontWeight: weight, letterSpacing: spacing);

  static ThemeData build(Brightness b) {
    final dark = b == Brightness.dark;
    final scheme = ColorScheme(
      brightness: b,
      primary: dark ? violetLight : violet,
      onPrimary: Colors.white,
      primaryContainer: dark ? const Color(0xFF3A2F8F) : const Color(0xFFE6E0FF),
      onPrimaryContainer: dark ? Colors.white : const Color(0xFF2A1F7A),
      secondary: coral,
      onSecondary: Colors.white,
      secondaryContainer: dark ? const Color(0xFF5A2A20) : const Color(0xFFFFE1D9),
      onSecondaryContainer: dark ? Colors.white : const Color(0xFF7A2410),
      tertiary: mint,
      onTertiary: ink,
      tertiaryContainer: dark ? const Color(0xFF0E4D40) : const Color(0xFFCFF7EC),
      onTertiaryContainer: dark ? Colors.white : const Color(0xFF064D3D),
      error: danger,
      onError: Colors.white,
      surface: dark ? ink : cream,
      onSurface: dark ? cream : ink,
      onSurfaceVariant: dark ? const Color(0xFFB9B6D9) : const Color(0xFF6B6785),
      surfaceContainerLowest: dark ? ink : paper,
      surfaceContainerLow: dark ? inkSoft : paper,
      surfaceContainer: dark ? inkSoft : const Color(0xFFFBF1DE),
      surfaceContainerHigh: dark ? inkCard : const Color(0xFFF6EAD2),
      surfaceContainerHighest: dark ? inkCard : const Color(0xFFF1E3C6),
      outline: dark ? const Color(0xFF6A68A0) : const Color(0xFF9A93B5),
      outlineVariant: dark ? const Color(0xFF3A3970) : line,
    );

    final base = ThemeData(brightness: b, useMaterial3: true, colorScheme: scheme, scaffoldBackgroundColor: scheme.surface);
    final text = base.textTheme.apply(bodyColor: scheme.onSurface, displayColor: scheme.onSurface);
    TextStyle? head(TextStyle? s) => s?.copyWith(fontFamily: display, fontWeight: FontWeight.w400, letterSpacing: -.2);

    return base.copyWith(
      textTheme: text.copyWith(
        displayLarge: head(text.displayLarge), displayMedium: head(text.displayMedium), displaySmall: head(text.displaySmall),
        headlineLarge: head(text.headlineLarge), headlineMedium: head(text.headlineMedium), headlineSmall: head(text.headlineSmall),
        titleLarge: head(text.titleLarge),
        titleMedium: text.titleMedium?.copyWith(fontWeight: FontWeight.w700),
        labelLarge: text.labelLarge?.copyWith(fontWeight: FontWeight.w800, letterSpacing: .3),
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        margin: EdgeInsets.zero,
        color: scheme.surfaceContainerLow,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24), side: BorderSide(color: scheme.outlineVariant)),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size.fromHeight(56),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
          textStyle: const TextStyle(fontFamily: display, fontSize: 15, letterSpacing: .3),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size.fromHeight(52),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
          side: BorderSide(color: scheme.outlineVariant, width: 1.5),
          textStyle: const TextStyle(fontWeight: FontWeight.w800),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: dark ? inkSoft : Colors.white,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: scheme.outlineVariant)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: scheme.outlineVariant)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: scheme.primary, width: 2)),
      ),
      chipTheme: ChipThemeData(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        side: BorderSide(color: scheme.outlineVariant),
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: dark ? cream : ink,
        contentTextStyle: TextStyle(color: dark ? ink : cream, fontWeight: FontWeight.w600),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
      dialogTheme: DialogThemeData(shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28))),
      bottomSheetTheme: const BottomSheetThemeData(showDragHandle: true, shape: RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(32)))),
    );
  }
}
