import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

/// Page transition for every route: a short fade + rise ("fade forwards") instead of the stock slide-up zoom.
const appPageTransitions = PageTransitionsTheme(builders: {TargetPlatform.android: FadeForwardsPageTransitionsBuilder()});

/// Makes the status and navigation bars transparent (edge-to-edge, so the app's own colours run behind them) and picks light or
/// dark system icons to match the current theme. Wrap the whole app with it (MaterialApp.builder).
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

/// Limits how much the system font size can enlarge CUSTOM chrome (bottom bars, tab pills) so its labels keep fitting.
/// Body text elsewhere is left unbounded, so people who need big text still get it where they read.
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
