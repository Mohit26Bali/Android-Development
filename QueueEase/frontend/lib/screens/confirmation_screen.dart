import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import '../models/booking.dart';
import '../utils/app_theme.dart';
import '../widgets/booking_ticket.dart';
import 'home_shell.dart';

/// Shown right after a successful booking: a drawn check mark, the ticket dropping in, and the stamp slamming down.
/// (Brief: "Display booking reference returned by backend": it is the big REF on the stub.)
class ConfirmationScreen extends StatefulWidget {
  final Booking booking;
  const ConfirmationScreen({super.key, required this.booking});
  @override
  State<ConfirmationScreen> createState() => _ConfirmationScreenState();
}

class _ConfirmationScreenState extends State<ConfirmationScreen> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1500))..forward();

  @override
  void initState() {
    super.initState();
    // A light "thunk" timed to when the ticket lands.
    Future.delayed(const Duration(milliseconds: 750), () => HapticFeedback.mediumImpact());
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  void _toTickets() {
    tabRequest.value = 1; // HomeShell switches to the Tickets tab
    Navigator.popUntil(context, (r) => r.isFirst);
  }

  @override
  Widget build(BuildContext context) {
    final b = widget.booking;
    return Scaffold(
      backgroundColor: QE.ink,
      body: Stack(fit: StackFit.expand, children: [
        const DecoratedBox(decoration: BoxDecoration(gradient: RadialGradient(center: Alignment(0, -.8), radius: 1.2, colors: [Color(0xFF3A2F8F), QE.ink]))),
        SafeArea(
          child: Column(children: [
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(22, 18, 22, 12),
                child: Column(children: [
                  // 1) Check mark draws itself inside a ring.
                  AnimatedBuilder(
                    animation: _c,
                    builder: (_, _) => CustomPaint(painter: _CheckPainter(Curves.easeOut.transform((_c.value / .5).clamp(0, 1))), size: const Size(86, 86)),
                  ),
                  const SizedBox(height: 14),
                  FadeTransition(
                    opacity: CurvedAnimation(parent: _c, curve: const Interval(.25, .55)),
                    child: Column(children: [
                      Text("You're booked!", style: Theme.of(context).textTheme.headlineMedium?.copyWith(color: Colors.white)),
                      const SizedBox(height: 4),
                      Text('Show this ticket at ${b.providerName}', textAlign: TextAlign.center, style: const TextStyle(color: Colors.white70)),
                    ]),
                  ),
                  const SizedBox(height: 20),
                  // 2) The ticket drops in from above with a bounce.
                  AnimatedBuilder(
                    animation: _c,
                    builder: (_, child) {
                      final t = Curves.bounceOut.transform(((_c.value - .2) / .6).clamp(0, 1));
                      return Opacity(opacity: ((_c.value - .15) / .2).clamp(0, 1), child: Transform.translate(offset: Offset(0, -90 * (1 - t)), child: child));
                    },
                    child: BookingTicket(booking: b, animateStamp: true),
                  ),
                ]),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(22, 0, 22, 16),
              child: Column(children: [
                FilledButton.icon(onPressed: _toTickets, icon: const Icon(Icons.confirmation_number_outlined), label: const Text('VIEW MY TICKETS')),
                TextButton(onPressed: () => Navigator.popUntil(context, (r) => r.isFirst), child: const Text('Back to explore', style: TextStyle(color: Colors.white70, fontWeight: FontWeight.w700))),
              ]),
            ),
          ]),
        ),
      ]),
    );
  }
}

/// Ring that fills, then a tick that is drawn stroke by stroke. [t] runs 0 to 1.
class _CheckPainter extends CustomPainter {
  final double t;
  _CheckPainter(this.t);
  @override
  void paint(Canvas canvas, Size size) {
    final c = size.center(Offset.zero);
    final r = size.width / 2 - 4;
    canvas.drawCircle(c, r, Paint()..color = QE.mint.withValues(alpha: .16 * t));
    final ring = Paint()..color = QE.mint..style = PaintingStyle.stroke..strokeWidth = 5..strokeCap = StrokeCap.round;
    canvas.drawArc(Rect.fromCircle(center: c, radius: r), -1.5708, 6.2832 * (t / .7).clamp(0, 1), false, ring);
    final tick = (t - .55) / .45;
    if (tick > 0) {
      final a = Offset(size.width * .28, size.height * .52), b = Offset(size.width * .45, size.height * .68), d = Offset(size.width * .74, size.height * .36);
      final path = Path()..moveTo(a.dx, a.dy);
      final first = (tick / .4).clamp(0, 1);
      path.lineTo(a.dx + (b.dx - a.dx) * first, a.dy + (b.dy - a.dy) * first);
      if (tick > .4) {
        final second = ((tick - .4) / .6).clamp(0, 1);
        path.lineTo(b.dx + (d.dx - b.dx) * second, b.dy + (d.dy - b.dy) * second);
      }
      canvas.drawPath(path, ring..strokeWidth = 6);
    }
  }

  @override
  bool shouldRepaint(_CheckPainter old) => old.t != t;
}
