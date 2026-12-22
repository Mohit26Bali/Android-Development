import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import '../utils/app_theme.dart';

// Small shared building blocks: category icons, loading / error / empty states, entrance animation, rolling numbers.

IconData categoryIcon(String c) => switch (c) {
      'Salon' => Icons.spa_outlined,
      'Barber' => Icons.content_cut,
      'Repair' => Icons.build_outlined,
      'Tailoring' => Icons.checkroom_outlined,
      'Cycles' => Icons.pedal_bike,
      'Pet Care' => Icons.pets,
      'Photography' => Icons.photo_camera_outlined,
      _ => Icons.storefront_outlined,
    };

/// Fades and slides a child up when it first appears. Higher [index] = slightly slower, so lists cascade in.
class FadeSlideIn extends StatelessWidget {
  final int index;
  final Widget child;
  const FadeSlideIn({super.key, required this.index, required this.child});
  @override
  Widget build(BuildContext context) => MediaQuery.disableAnimationsOf(context) ? child : TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: 1),
        duration: Duration(milliseconds: 380 + math.min(index, 8) * 90),
        curve: Curves.easeOutCubic,
        builder: (_, t, c) => Opacity(opacity: t, child: Transform.translate(offset: Offset(0, 30 * (1 - t)), child: c)),
        child: child,
      );
}

/// A number that ROLLS to its new value: the old digits slide up and out while the new ones drop in from below.
/// Used for "now serving", which changes every few seconds.
class RollingNumber extends StatelessWidget {
  final int value;
  final TextStyle style;
  const RollingNumber(this.value, {super.key, required this.style});
  @override
  Widget build(BuildContext context) => ClipRect(
        child: AnimatedSwitcher(
          duration: const Duration(milliseconds: 450),
          switchInCurve: Curves.easeOutBack,
          switchOutCurve: Curves.easeIn,
          transitionBuilder: (child, anim) {
            // The incoming child starts below and rises; the outgoing one reverses the same path upward.
            final isNew = child.key == ValueKey(value);
            final offset = Tween<Offset>(begin: isNew ? const Offset(0, .9) : const Offset(0, -.9), end: Offset.zero).animate(anim);
            return SlideTransition(position: offset, child: FadeTransition(opacity: anim, child: child));
          },
          child: Text('$value', key: ValueKey(value), style: style),
        ),
      );
}

/// A softly pulsing dot: marks anything "live" (queues, your turn).
class PulseDot extends StatefulWidget {
  final Color color;
  final double size;
  const PulseDot({super.key, required this.color, this.size = 10});
  @override
  State<PulseDot> createState() => _PulseDotState();
}

class _PulseDotState extends State<PulseDot> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1200))..repeat();
  @override
  void dispose() { _c.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) => SizedBox(
        width: widget.size * 2.4,
        height: widget.size * 2.4,
        child: AnimatedBuilder(
          animation: _c,
          builder: (_, _) => Stack(alignment: Alignment.center, children: [
            Container(
              width: widget.size * (1 + 1.4 * _c.value),
              height: widget.size * (1 + 1.4 * _c.value),
              decoration: BoxDecoration(shape: BoxShape.circle, color: widget.color.withValues(alpha: .35 * (1 - _c.value))),
            ),
            Container(width: widget.size, height: widget.size, decoration: BoxDecoration(shape: BoxShape.circle, color: widget.color)),
          ]),
        ),
      );
}

/// Pulsing grey ticket-shaped placeholders for the first load.
class SkeletonList extends StatefulWidget {
  final int count;
  final double height;
  const SkeletonList({super.key, this.count = 4, this.height = 210});
  @override
  State<SkeletonList> createState() => _SkeletonListState();
}

class _SkeletonListState extends State<SkeletonList> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 900))..repeat(reverse: true);
  @override
  void dispose() { _c.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) {
    final base = Theme.of(context).colorScheme.surfaceContainerHighest;
    return FadeTransition(
      opacity: Tween(begin: .35, end: 1.0).animate(_c),
      child: ListView.separated(
        physics: const NeverScrollableScrollPhysics(),
        padding: const EdgeInsets.all(20),
        itemCount: widget.count,
        separatorBuilder: (_, _) => const SizedBox(height: 16),
        itemBuilder: (_, _) => Container(height: widget.height, decoration: BoxDecoration(color: base, borderRadius: BorderRadius.circular(26))),
      ),
    );
  }
}

class ErrorView extends StatelessWidget {
  final String message;
  final bool isNetwork;
  final VoidCallback onRetry;
  final VoidCallback? onSettings;
  const ErrorView({super.key, required this.message, required this.isNetwork, required this.onRetry, this.onSettings});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          _Badge(icon: isNetwork ? Icons.wifi_off_rounded : Icons.error_outline, color: QE.coral),
          const SizedBox(height: 20),
          Text(isNetwork ? 'Can\'t reach the counter' : 'Lost your place in line', style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 8),
          Text(message, textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant)),
          const SizedBox(height: 24),
          FilledButton.icon(onPressed: onRetry, icon: const Icon(Icons.refresh), label: const Text('TRY AGAIN')),
          if (onSettings != null) TextButton.icon(onPressed: onSettings, icon: const Icon(Icons.settings_ethernet), label: const Text('Change server address')),
        ]),
      ),
    );
  }
}

class EmptyView extends StatelessWidget {
  final IconData icon;
  final String title, subtitle;
  final Widget? action;
  const EmptyView({super.key, required this.icon, required this.title, required this.subtitle, this.action});
  @override
  Widget build(BuildContext context) => Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            _Badge(icon: icon, color: Theme.of(context).colorScheme.primary),
            const SizedBox(height: 20),
            Text(title, textAlign: TextAlign.center, style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 8),
            Text(subtitle, textAlign: TextAlign.center, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
            if (action != null) ...[const SizedBox(height: 20), action!],
          ]),
        ),
      );
}

/// Icon in a dashed ring: the empty/error illustration, echoing the ticket perforation.
class _Badge extends StatelessWidget {
  final IconData icon;
  final Color color;
  const _Badge({required this.icon, required this.color});
  @override
  Widget build(BuildContext context) => CustomPaint(
        painter: _RingPainter(color),
        child: SizedBox(width: 112, height: 112, child: Icon(icon, size: 46, color: color)),
      );
}

class _RingPainter extends CustomPainter {
  final Color color;
  _RingPainter(this.color);
  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()..color = color.withValues(alpha: .55)..style = PaintingStyle.stroke..strokeWidth = 3..strokeCap = StrokeCap.round;
    final r = size.width / 2 - 3;
    const dashes = 26;
    for (var i = 0; i < dashes; i++) {
      final a = i * 2 * math.pi / dashes;
      canvas.drawArc(Rect.fromCircle(center: size.center(Offset.zero), radius: r), a, 2 * math.pi / dashes * .55, false, p);
    }
    canvas.drawCircle(size.center(Offset.zero), r - 10, Paint()..color = color.withValues(alpha: .1));
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.color != color;
}

/// Small rounded status label ("BOOKED", "CANCELLED", ...).
class StatusPill extends StatelessWidget {
  final String text;
  final Color color;
  const StatusPill(this.text, {super.key, required this.color});
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(color: color.withValues(alpha: .15), borderRadius: BorderRadius.circular(20)),
        child: Text(text, style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.w800, letterSpacing: .8)),
      );
}
