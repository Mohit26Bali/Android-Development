import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';

// Visual effects used across the app: staggered entrances, the freshness ring/bar and confetti.

/// Fades and slides a child up when it first appears. Higher [index] = slightly slower, which
/// makes a list "cascade" in without per-item controllers.
class FadeSlideIn extends StatelessWidget {
  final int index;
  final Widget child;
  const FadeSlideIn({super.key, required this.index, required this.child});
  @override
  Widget build(BuildContext context) => MediaQuery.disableAnimationsOf(context) ? child : TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: 1),
        duration: Duration(milliseconds: 350 + math.min(index, 8) * 80),
        curve: Curves.easeOutCubic,
        builder: (_, t, c) => Opacity(opacity: t, child: Transform.translate(offset: Offset(0, 28 * (1 - t)), child: c)),
        child: child,
      );
}

/// Slim bar showing how much shelf life is left. Animates from empty to the value (and between values).
class FreshnessBar extends StatelessWidget {
  final int percent; // 0-100
  final Color color;
  const FreshnessBar({super.key, required this.percent, required this.color});
  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: percent / 100),
        duration: const Duration(milliseconds: 800),
        curve: Curves.easeOutCubic,
        builder: (_, v, _) => ClipRRect(
          borderRadius: BorderRadius.circular(6),
          child: LinearProgressIndicator(value: v, minHeight: 6, color: color, backgroundColor: color.withValues(alpha: .15)),
        ),
      );
}

/// Donut chart of the pantry's health: fresh / expiring soon / expired / no expiry.
/// The sweep animates in on first build; the centre shows [centre].
class FreshnessRing extends StatelessWidget {
  final int fresh, soon, expired, none;
  final Color freshColor, soonColor, expiredColor, noneColor;
  final Widget centre;
  final double size;
  const FreshnessRing({
    super.key, required this.fresh, required this.soon, required this.expired, required this.none,
    required this.freshColor, required this.soonColor, required this.expiredColor, required this.noneColor,
    required this.centre, this.size = 150,
  });

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: 1),
        duration: const Duration(milliseconds: 1100),
        curve: Curves.easeOutCubic,
        builder: (_, t, _) => SizedBox(
          width: size,
          height: size,
          child: CustomPaint(
            painter: _RingPainter([
              (fresh, freshColor), (soon, soonColor), (expired, expiredColor), (none, noneColor),
            ], t, Theme.of(context).colorScheme.surfaceContainerHighest),
            child: Center(child: centre),
          ),
        ),
      );
}

class _RingPainter extends CustomPainter {
  final List<(int, Color)> parts;
  final double progress;
  final Color track;
  _RingPainter(this.parts, this.progress, this.track);

  @override
  void paint(Canvas canvas, Size size) {
    const stroke = 16.0;
    final rect = Offset.zero & size;
    final arcRect = rect.deflate(stroke / 2);
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(arcRect, 0, math.pi * 2, false, paint..color = track);
    final total = parts.fold<int>(0, (s, p) => s + p.$1);
    if (total == 0) return;
    // Small gaps between segments so the round caps do not overlap.
    const gap = 0.12;
    final usable = math.pi * 2 - gap * parts.where((p) => p.$1 > 0).length;
    double start = -math.pi / 2;
    for (final (count, color) in parts) {
      if (count == 0) continue;
      final sweep = usable * count / total * progress;
      canvas.drawArc(arcRect, start, math.max(sweep, 0.001), false, paint..color = color);
      start += usable * count / total + gap;
    }
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.progress != progress || old.parts != parts;
}

// ---------------------------------------------------------------- Confetti

/// Fires a one-shot confetti burst over the whole screen (used for "used it all", basket complete, cooked a meal).
void showConfetti(BuildContext context) {
  final overlay = Overlay.of(context, rootOverlay: true);
  late OverlayEntry entry;
  entry = OverlayEntry(builder: (_) => _Confetti(onDone: () => entry.remove()));
  overlay.insert(entry);
}

class _Confetti extends StatefulWidget {
  final VoidCallback onDone;
  const _Confetti({required this.onDone});
  @override
  State<_Confetti> createState() => _ConfettiState();
}

class _Particle {
  final double x, vx, vy, spin, size;
  final Color color;
  _Particle(this.x, this.vx, this.vy, this.spin, this.size, this.color);
}

class _ConfettiState extends State<_Confetti> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 2200))
    ..forward().whenComplete(widget.onDone);
  late final List<_Particle> _ps;

  @override
  void initState() {
    super.initState();
    final r = math.Random();
    const colors = [Color(0xFF2E7D5B), Color(0xFFE08A00), Color(0xFFE5484D), Color(0xFF3B82F6), Color(0xFFF5C518), Color(0xFFB455E0)];
    _ps = List.generate(80, (_) => _Particle(
          .5 + (r.nextDouble() - .5) * .2, // start near the centre-top
          (r.nextDouble() - .5) * 1.6,
          -(.6 + r.nextDouble() * 1.1), // initial upward burst
          (r.nextDouble() - .5) * 12,
          6 + r.nextDouble() * 6,
          colors[r.nextInt(colors.length)],
        ));
  }

  @override
  void dispose() { _c.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) => IgnorePointer(
        child: AnimatedBuilder(animation: _c, builder: (_, _) => CustomPaint(size: Size.infinite, painter: _ConfettiPainter(_ps, _c.value))),
      );
}

class _ConfettiPainter extends CustomPainter {
  final List<_Particle> ps;
  final double t;
  _ConfettiPainter(this.ps, this.t);

  @override
  void paint(Canvas canvas, Size size) {
    for (final p in ps) {
      // Simple physics: initial velocity + gravity, fading out near the end.
      final x = size.width * (p.x + p.vx * t * .5);
      final y = size.height * (.35 + p.vy * t * .5 + 1.4 * t * t);
      canvas.save();
      canvas.translate(x, y);
      canvas.rotate(p.spin * t);
      canvas.drawRRect(
        RRect.fromRectAndRadius(Rect.fromCenter(center: Offset.zero, width: p.size, height: p.size * .55), const Radius.circular(2)),
        Paint()..color = p.color.withValues(alpha: (1 - t * t).clamp(0, 1)),
      );
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(_ConfettiPainter old) => old.t != t;
}
