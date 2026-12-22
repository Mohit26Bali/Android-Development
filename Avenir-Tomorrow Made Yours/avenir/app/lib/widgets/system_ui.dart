import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

/// Page transition for every route: a short fade and rise instead of the stock slide-up zoom.
const appPageTransitions = PageTransitionsTheme(builders: {TargetPlatform.android: FadeForwardsPageTransitionsBuilder()});

/// Makes the status and navigation bars transparent (edge-to-edge) and picks light or dark system icons to match the theme.
/// Wrap the whole app with it (MaterialApp.builder).
class SystemUiScope extends StatelessWidget {
  final Widget child;
  const SystemUiScope({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final icons = dark ? Brightness.light : Brightness.dark;
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle(
        statusBarColor: Colors.transparent,
        systemNavigationBarColor: Colors.transparent,
        systemNavigationBarContrastEnforced: false,
        statusBarIconBrightness: icons,
        systemNavigationBarIconBrightness: icons,
      ),
      child: child,
    );
  }
}

/// Limits how much the system font size can enlarge custom chrome (bottom bars) so its labels keep fitting.
/// Body text elsewhere is left unbounded.
class TextScaleCap extends StatelessWidget {
  final double max;
  final Widget child;
  const TextScaleCap({super.key, required this.child, this.max = 1.3});

  @override
  Widget build(BuildContext context) {
    final mq = MediaQuery.of(context);
    return MediaQuery(data: mq.copyWith(textScaler: mq.textScaler.clamp(maxScaleFactor: max)), child: child);
  }
}
