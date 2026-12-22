import 'package:material_ui/material_ui.dart';

/// Limits how much the phone's font-size setting can enlarge custom chrome such as the bottom bar,
/// so its labels keep fitting. Body text elsewhere is left unbounded.
class TextScaleCap extends StatelessWidget {
  final double max;
  final Widget child;
  const TextScaleCap({super.key, required this.child, this.max = 1.3});

  @override
  Widget build(BuildContext context) {
    final mq = MediaQuery.of(context);
    return MediaQuery(
      data: mq.copyWith(textScaler: mq.textScaler.clamp(maxScaleFactor: max)),
      child: child,
    );
  }
}
