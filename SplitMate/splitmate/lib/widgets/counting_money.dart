import 'package:material_ui/material_ui.dart';

import '../utils/format.dart';

// An amount that counts up (or down) to its new value
class CountingMoney extends StatelessWidget {
  final double amount;
  final String prefix;
  final TextStyle? style;

  const CountingMoney({
    super.key,
    required this.amount,
    this.prefix = '',
    this.style,
  });

  @override
  Widget build(BuildContext context) {
    // When "end" changes, it animates from the number now shown to the new one
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: amount),
      duration: const Duration(milliseconds: 300),
      curve: Curves.easeOut,
      builder: (context, value, _) =>
          Text('$prefix${money(value)}', style: style),
    );
  }
}
