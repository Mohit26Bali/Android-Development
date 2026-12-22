import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import '../utils/app_theme.dart';

// The signature visual of QueueEase: cards that look like paper tickets: side notches, a perforated tear line,
// a barcode stub and a rubber stamp. Tickets stay cream-and-ink in BOTH light and dark mode so they "glow" on navy.

/// Outline of a ticket: rounded corners plus a half-circle bite out of both sides at [notchY].
class TicketClipper extends CustomClipper<Path> {
  final double notchY;
  final double notchRadius;
  final double cornerRadius;
  const TicketClipper({required this.notchY, this.notchRadius = 12, this.cornerRadius = 24});

  @override
  Path getClip(Size size) {
    final r = cornerRadius;
    final n = notchRadius;
    return Path()
      ..moveTo(r, 0)
      ..lineTo(size.width - r, 0)
      ..arcToPoint(Offset(size.width, r), radius: Radius.circular(r))
      ..lineTo(size.width, notchY - n)
      // right notch (bites inward, so the arc runs counter-clockwise)
      ..arcToPoint(Offset(size.width, notchY + n), radius: Radius.circular(n), clockwise: false)
      ..lineTo(size.width, size.height - r)
      ..arcToPoint(Offset(size.width - r, size.height), radius: Radius.circular(r))
      ..lineTo(r, size.height)
      ..arcToPoint(Offset(0, size.height - r), radius: Radius.circular(r))
      ..lineTo(0, notchY + n)
      ..arcToPoint(Offset(0, notchY - n), radius: Radius.circular(n), clockwise: false)
      ..lineTo(0, r)
      ..arcToPoint(Offset(r, 0), radius: Radius.circular(r))
      ..close();
  }

  @override
  bool shouldReclip(TicketClipper old) => old.notchY != notchY || old.notchRadius != notchRadius || old.cornerRadius != cornerRadius;
}

/// A ticket with a main body ([top]) and a tear-off [stub] of fixed height. PhysicalShape draws a soft shadow that
/// follows the notched outline (a plain ClipPath would clip the shadow away).
class TicketCard extends StatelessWidget {
  final Widget top;
  final Widget stub;
  final double stubHeight;
  final Color color;
  final double elevation;
  final VoidCallback? onTap;

  const TicketCard({super.key, required this.top, required this.stub, this.stubHeight = 84, this.color = QE.cream, this.elevation = 6, this.onTap});

  @override
  Widget build(BuildContext context) {
    // The clipper receives the FULL size, so the notch sits exactly where the stub begins: size.height - stubHeight.
    final clipper = _StubClipper(stubHeight);
    return PhysicalShape(
      clipper: clipper,
      color: color,
      elevation: elevation,
      shadowColor: Colors.black.withValues(alpha: .45),
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          onTap: onTap,
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            top,
            SizedBox(height: 24, child: Center(child: DashedLine(color: QE.ink.withValues(alpha: .25)))),
            SizedBox(height: stubHeight - 24, child: stub),
          ]),
        ),
      ),
    );
  }
}

class _StubClipper extends CustomClipper<Path> {
  final double stubHeight;
  _StubClipper(this.stubHeight);
  @override
  Path getClip(Size size) => TicketClipper(notchY: size.height - stubHeight + 12).getClip(size);
  @override
  bool shouldReclip(_StubClipper old) => old.stubHeight != stubHeight;
}

/// The perforation: a horizontal dashed line that sits between the notches.
class DashedLine extends StatelessWidget {
  final Color color;
  const DashedLine({super.key, required this.color});
  @override
  Widget build(BuildContext context) => CustomPaint(painter: _DashPainter(color), size: const Size(double.infinity, 2));
}

class _DashPainter extends CustomPainter {
  final Color color;
  _DashPainter(this.color);
  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()..color = color..strokeWidth = 2..strokeCap = StrokeCap.round;
    const dash = 7.0, gap = 6.0, inset = 18.0;
    for (double x = inset; x < size.width - inset; x += dash + gap) {
      canvas.drawLine(Offset(x, 1), Offset(math.min(x + dash, size.width - inset), 1), p);
    }
  }

  @override
  bool shouldRepaint(_DashPainter old) => old.color != color;
}

/// A barcode generated from [data]: the same reference always draws the same bars, so it looks like a real scannable code.
class Barcode extends StatelessWidget {
  final String data;
  final double height;
  final Color color;
  const Barcode({super.key, required this.data, this.height = 38, this.color = QE.ink});
  @override
  Widget build(BuildContext context) => CustomPaint(painter: _BarcodePainter(data, color), size: Size(double.infinity, height));
}

class _BarcodePainter extends CustomPainter {
  final String data;
  final Color color;
  _BarcodePainter(this.data, this.color);

  @override
  void paint(Canvas canvas, Size size) {
    // Deterministic pseudo-random widths from the characters (a tiny LCG seeded by the data).
    var seed = data.codeUnits.fold<int>(7, (a, c) => (a * 31 + c) & 0x7fffffff);
    int next() {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed;
    }

    final paint = Paint()..color = color;
    double x = 0;
    var bar = true;
    while (x < size.width) {
      final w = 1.5 + (next() % 4) * 1.2;
      if (bar) canvas.drawRect(Rect.fromLTWH(x, 0, math.min(w, size.width - x), size.height), paint);
      x += w;
      bar = !bar;
    }
  }

  @override
  bool shouldRepaint(_BarcodePainter old) => old.data != data || old.color != color;
}

/// A rubber-stamp label ("BOOKED", "CANCELLED") that slams in: scales down from large with a slight rotation.
class Stamp extends StatelessWidget {
  final String text;
  final Color color;
  final double angle;
  final bool animate;
  const Stamp(this.text, {super.key, required this.color, this.angle = -.18, this.animate = true});

  @override
  Widget build(BuildContext context) {
    final stamp = Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
      decoration: BoxDecoration(border: Border.all(color: color, width: 3), borderRadius: BorderRadius.circular(8)),
      child: Text(text, style: TextStyle(fontFamily: QE.display, color: color, fontSize: 16, letterSpacing: 2)),
    );
    if (!animate) return Transform.rotate(angle: angle, child: stamp);
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: const Duration(milliseconds: 520),
      curve: Curves.bounceOut,
      builder: (_, t, child) => Opacity(
        opacity: t.clamp(0, 1),
        child: Transform.rotate(angle: angle * (.4 + .6 * t), child: Transform.scale(scale: 2.2 - 1.2 * t, child: child)),
      ),
      child: stamp,
    );
  }
}
