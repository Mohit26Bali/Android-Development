import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import '../utils/app_theme.dart';

// Celebration effects: a "+15 ⭐" bubble that floats up from where you tapped, and a confetti burst for big moments.

/// Floats a short label (like "+15 ⭐") up from [origin] (global screen position) and fades it out.
void showPointsPop(BuildContext context, String text, Offset origin) {
  final overlay = Overlay.of(context, rootOverlay: true);
  late OverlayEntry entry;
  entry = OverlayEntry(builder: (_) => _PointsPop(text: text, origin: origin, onDone: () => entry.remove()));
  overlay.insert(entry);
}

class _PointsPop extends StatefulWidget {
  final String text;
  final Offset origin;
  final VoidCallback onDone;
  const _PointsPop({required this.text, required this.origin, required this.onDone});
  @override
  State<_PointsPop> createState() => _PointsPopState();
}

class _PointsPopState extends State<_PointsPop> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1100))..forward().whenComplete(widget.onDone);
  @override
  void dispose() { _c.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) => IgnorePointer(
        child: AnimatedBuilder(
          animation: _c,
          builder: (_, _) {
            final t = _c.value;
            final pop = Curves.elasticOut.transform((t / .35).clamp(0, 1)); // springs in
            return Positioned(
              left: widget.origin.dx - 60,
              top: widget.origin.dy - 30 - 90 * Curves.easeOut.transform(t),
              width: 120,
              child: Opacity(
                opacity: t < .7 ? 1 : (1 - (t - .7) / .3),
                child: Transform.scale(
                  scale: .4 + .6 * pop,
                  child: Container(
                    alignment: Alignment.center,
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    decoration: BoxDecoration(color: CC.butter, borderRadius: BorderRadius.circular(30), boxShadow: [BoxShadow(color: CC.butter.withValues(alpha: .6), blurRadius: 18)]),
                    child: Text(widget.text, style: CC.head(size: 22, color: CC.plum)),
                  ),
                ),
              ),
            );
          },
        ),
      );
}

/// Fires a one-shot confetti burst over the whole screen (all of today's tasks done, a new weekly winner...).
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
  final bool circle;
  _Particle(this.x, this.vx, this.vy, this.spin, this.size, this.color, this.circle);
}

class _ConfettiState extends State<_Confetti> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 2400))..forward().whenComplete(widget.onDone);
  late final List<_Particle> _ps;

  @override
  void initState() {
    super.initState();
    final r = math.Random();
    const colors = [CC.coral, CC.sage, CC.sky, CC.butter, CC.lilac, CC.rose];
    _ps = List.generate(90, (_) => _Particle(
          .5 + (r.nextDouble() - .5) * .25, (r.nextDouble() - .5) * 1.8, -(.6 + r.nextDouble() * 1.2),
          (r.nextDouble() - .5) * 12, 7 + r.nextDouble() * 7, colors[r.nextInt(colors.length)], r.nextBool()));
  }

  @override
  void dispose() { _c.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) =>
      IgnorePointer(child: AnimatedBuilder(animation: _c, builder: (_, _) => CustomPaint(size: Size.infinite, painter: _ConfettiPainter(_ps, _c.value))));
}

class _ConfettiPainter extends CustomPainter {
  final List<_Particle> ps;
  final double t;
  _ConfettiPainter(this.ps, this.t);
  @override
  void paint(Canvas canvas, Size size) {
    for (final p in ps) {
      final x = size.width * (p.x + p.vx * t * .5);
      final y = size.height * (.4 + p.vy * t * .5 + 1.4 * t * t); // burst up, then gravity pulls down
      final paint = Paint()..color = p.color.withValues(alpha: (1 - t * t).clamp(0, 1));
      canvas.save();
      canvas.translate(x, y);
      canvas.rotate(p.spin * t);
      if (p.circle) {
        canvas.drawCircle(Offset.zero, p.size / 2, paint);
      } else {
        canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromCenter(center: Offset.zero, width: p.size, height: p.size * .55), const Radius.circular(2)), paint);
      }
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(_ConfettiPainter old) => old.t != t;
}
