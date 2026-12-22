import 'package:material_ui/material_ui.dart';

/// FixIt's identity: a WORKSHOP / WORK-ORDER look. Graphite and concrete with HAZARD YELLOW as the action colour,
/// condensed industrial headings (Barlow Condensed) and monospaced ticket codes (IBM Plex Mono).
/// Residents see the light "concrete" theme; technicians see the dark "control room" theme (the app switches with the role).
class FX {
  static const graphite = Color(0xFF16181C);
  static const steel = Color(0xFF23262C);
  static const steelHi = Color(0xFF2F333B);
  static const concrete = Color(0xFFEDEAE3);
  static const paper = Color(0xFFF8F6F1);
  static const line = Color(0xFFD9D4C8);
  static const hazard = Color(0xFFFFC400); // primary action colour
  static const hazardDeep = Color(0xFFE5A800);
  static const orange = Color(0xFFFF6A13);

  // Status colours: one per stage of the pipeline.
  static const open = Color(0xFFFF6A13);
  static const inProgress = Color(0xFF2F80FF);
  static const onHold = Color(0xFF9A7BFF);
  static const resolved = Color(0xFF22C068);

  // Priority colours.
  static const high = Color(0xFFE5484D);
  static const medium = Color(0xFFFFB020);
  static const low = Color(0xFF8A93A3);

  static const display = 'BarlowCondensed';

  /// Monospace for ticket codes, dates and counters.
  static TextStyle mono({double size = 13, Color? color, FontWeight weight = FontWeight.w700, double? spacing}) =>
      TextStyle(fontFamily: 'PlexMono', fontSize: size, color: color, fontWeight: weight, letterSpacing: spacing);

  /// Condensed uppercase heading style used all over the app.
  static TextStyle head({double size = 24, Color? color, double spacing = .6}) =>
      TextStyle(fontFamily: display, fontWeight: FontWeight.w800, fontSize: size, color: color, letterSpacing: spacing, height: 1.05);

  static ThemeData build(Brightness b) {
    final dark = b == Brightness.dark;
    final scheme = ColorScheme(
      brightness: b,
      primary: hazard,
      onPrimary: graphite,
      primaryContainer: dark ? const Color(0xFF4A3D00) : const Color(0xFFFFE9A6),
      onPrimaryContainer: dark ? const Color(0xFFFFE9A6) : graphite,
      secondary: orange,
      onSecondary: Colors.white,
      secondaryContainer: dark ? const Color(0xFF5A2A0A) : const Color(0xFFFFDCC4),
      onSecondaryContainer: dark ? Colors.white : const Color(0xFF5A2A0A),
      tertiary: inProgress,
      onTertiary: Colors.white,
      error: high,
      onError: Colors.white,
      surface: dark ? graphite : concrete,
      onSurface: dark ? const Color(0xFFF1EFEA) : graphite,
      onSurfaceVariant: dark ? const Color(0xFFA9ADB6) : const Color(0xFF5F646D),
      surfaceContainerLowest: dark ? graphite : paper,
      surfaceContainerLow: dark ? steel : paper,
      surfaceContainer: dark ? steel : const Color(0xFFF1EEE6),
      surfaceContainerHigh: dark ? steelHi : const Color(0xFFE8E4DA),
      surfaceContainerHighest: dark ? steelHi : const Color(0xFFDFDACE),
      outline: dark ? const Color(0xFF6F7580) : const Color(0xFF8B8F98),
      outlineVariant: dark ? const Color(0xFF383C45) : line,
    );

    final base = ThemeData(brightness: b, useMaterial3: true, colorScheme: scheme, scaffoldBackgroundColor: scheme.surface);
    final text = base.textTheme.apply(bodyColor: scheme.onSurface, displayColor: scheme.onSurface);
    TextStyle? h(TextStyle? s, {double spacing = .5}) => s?.copyWith(fontFamily: display, fontWeight: FontWeight.w800, letterSpacing: spacing);

    return base.copyWith(
      textTheme: text.copyWith(
        displayLarge: h(text.displayLarge), displayMedium: h(text.displayMedium), displaySmall: h(text.displaySmall),
        headlineLarge: h(text.headlineLarge), headlineMedium: h(text.headlineMedium), headlineSmall: h(text.headlineSmall),
        titleLarge: h(text.titleLarge),
        titleMedium: text.titleMedium?.copyWith(fontWeight: FontWeight.w700),
        labelLarge: text.labelLarge?.copyWith(fontFamily: display, fontWeight: FontWeight.w800, letterSpacing: 1.2, fontSize: 16),
      ),
      appBarTheme: AppBarTheme(backgroundColor: Colors.transparent, elevation: 0, scrolledUnderElevation: 0, foregroundColor: scheme.onSurface, titleTextStyle: head(size: 24, color: scheme.onSurface)),
      cardTheme: CardThemeData(
        elevation: 0,
        margin: EdgeInsets.zero,
        color: scheme.surfaceContainerLow,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18), side: BorderSide(color: scheme.outlineVariant, width: 1.5)),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: hazard,
          foregroundColor: graphite,
          disabledBackgroundColor: hazard.withValues(alpha: .35),
          minimumSize: const Size.fromHeight(56),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          textStyle: const TextStyle(fontFamily: display, fontWeight: FontWeight.w800, fontSize: 18, letterSpacing: 1.2),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: scheme.onSurface,
          minimumSize: const Size.fromHeight(52),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          side: BorderSide(color: scheme.outline, width: 1.5),
          textStyle: const TextStyle(fontFamily: display, fontWeight: FontWeight.w800, fontSize: 17, letterSpacing: 1),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: dark ? steelHi : Colors.white,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: scheme.outlineVariant, width: 1.5)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: scheme.outlineVariant, width: 1.5)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: hazardDeep, width: 2.5)),
      ),
      chipTheme: ChipThemeData(shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)), side: BorderSide(color: scheme.outlineVariant)),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: dark ? const Color(0xFFF1EFEA) : graphite,
        contentTextStyle: TextStyle(color: dark ? graphite : const Color(0xFFF1EFEA), fontWeight: FontWeight.w600),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
      dialogTheme: DialogThemeData(backgroundColor: scheme.surfaceContainerLow, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22))),
      bottomSheetTheme: BottomSheetThemeData(backgroundColor: scheme.surfaceContainerLow, showDragHandle: true, shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(26)))),
    );
  }
}
