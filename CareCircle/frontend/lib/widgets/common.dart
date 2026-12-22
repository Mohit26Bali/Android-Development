import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import '../models/profile.dart';
import '../utils/app_theme.dart';

// Shared building blocks: emoji + colour per category, member avatars, progress ring, entrance animation,
// loading / error / empty states.

String categoryEmoji(String c) => switch (c) {
      'Cleaning' => '🧹',
      'Kitchen' => '🍳',
      'Laundry' => '🧺',
      'Plants' => '🪴',
      'Pets' => '🐶',
      'Shopping' => '🛒',
      'Bills' => '💳',
      'School' => '🎒',
      'Events' => '🎉',
      _ => '✨',
    };

Color categoryColor(String c) => switch (c) {
      'Cleaning' => CC.sky,
      'Kitchen' => CC.butter,
      'Laundry' => CC.lilac,
      'Plants' => CC.sage,
      'Pets' => CC.coral,
      'Shopping' => CC.rose,
      'Bills' => const Color(0xFF7FB2F0),
      'School' => const Color(0xFFA38CF0),
      'Events' => CC.rose,
      _ => CC.butter,
    };

Color priorityColor(String p) => switch (p) { 'HIGH' => CC.coral, 'MEDIUM' => CC.butter, _ => CC.sage };

/// "⭐", "⭐⭐", "⭐⭐⭐" for LOW / MEDIUM / HIGH.
String priorityStars(String p) => switch (p) { 'HIGH' => '⭐⭐⭐', 'MEDIUM' => '⭐⭐', _ => '⭐' };

/// A member's emoji in a circle of their own colour. [ring] draws a white ring (used on selected states).
class Avatar extends StatelessWidget {
  final String emoji, color;
  final double size;
  final bool ring;
  const Avatar({super.key, required this.emoji, required this.color, this.size = 48, this.ring = false});

  Avatar.profile(Profile p, {Key? key, double size = 48, bool ring = false}) : this(key: key, emoji: p.avatarEmoji, color: p.color, size: size, ring: ring);

  @override
  Widget build(BuildContext context) => Container(
        width: size, height: size,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: CC.hex(color),
          border: ring ? Border.all(color: Colors.white, width: size * .07) : null,
          boxShadow: ring ? [BoxShadow(color: CC.hex(color).withValues(alpha: .5), blurRadius: 14)] : null,
        ),
        child: Text(emoji, style: TextStyle(fontSize: size * .52, height: 1.1)),
      );
}

/// Fades and slides a child up when it first appears. Higher [index] = slightly slower, so lists cascade in.
class FadeSlideIn extends StatelessWidget {
  final int index;
  final Widget child;
  const FadeSlideIn({super.key, required this.index, required this.child});
  @override
  Widget build(BuildContext context) => MediaQuery.disableAnimationsOf(context) ? child : TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: 1),
        duration: Duration(milliseconds: 380 + math.min(index, 8) * 80),
        curve: Curves.easeOutBack,
        builder: (_, t, c) => Opacity(opacity: t.clamp(0, 1), child: Transform.translate(offset: Offset(0, 24 * (1 - t)), child: c)),
        child: child,
      );
}

/// Numbers count up from 0 when first shown.
class CountUp extends StatelessWidget {
  final int value;
  final TextStyle style;
  const CountUp(this.value, {super.key, required this.style});
  @override
  Widget build(BuildContext context) => MediaQuery.disableAnimationsOf(context) ? Text('$value', style: style) : TweenAnimationBuilder<int>(
        tween: IntTween(begin: 0, end: value),
        duration: const Duration(milliseconds: 800),
        curve: Curves.easeOutCubic,
        builder: (_, v, _) => Text('$v', style: style),
      );
}

/// A round progress ring that animates to [progress] (0 to 1) with a [child] in the middle.
class ProgressRing extends StatelessWidget {
  final double progress;
  final double size;
  final Color color;
  final Widget child;
  const ProgressRing({super.key, required this.progress, required this.color, required this.child, this.size = 130});
  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: progress.clamp(0, 1)),
        duration: const Duration(milliseconds: 900),
        curve: Curves.easeOutCubic,
        builder: (_, v, _) => SizedBox(
          width: size, height: size,
          child: CustomPaint(painter: _RingPainter(v, color, Theme.of(context).colorScheme.outlineVariant), child: Center(child: child)),
        ),
      );
}

class _RingPainter extends CustomPainter {
  final double value;
  final Color color, track;
  _RingPainter(this.value, this.color, this.track);
  @override
  void paint(Canvas canvas, Size size) {
    const stroke = 14.0;
    final rect = Offset.zero & size;
    final arc = rect.deflate(stroke / 2);
    final p = Paint()..style = PaintingStyle.stroke..strokeWidth = stroke..strokeCap = StrokeCap.round;
    canvas.drawArc(arc, 0, math.pi * 2, false, p..color = track);
    if (value > 0) canvas.drawArc(arc, -math.pi / 2, math.pi * 2 * value, false, p..color = color);
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.value != value || old.color != color || old.track != track;
}

/// A mood face for a 0 to 1 progress value: sleepy, then happier, then party.
String moodFor(double progress, {bool anyWork = true}) {
  if (!anyWork) return '😎';
  if (progress >= 1) return '🥳';
  if (progress >= .66) return '😄';
  if (progress >= .33) return '🙂';
  return '😴';
}

/// Pulsing grey placeholders for the first load.
class SkeletonList extends StatefulWidget {
  final int count;
  final double height;
  const SkeletonList({super.key, this.count = 5, this.height = 84});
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
        separatorBuilder: (_, _) => const SizedBox(height: 14),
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
  Widget build(BuildContext context) => Center(
        child: Padding(
          padding: const EdgeInsets.all(28),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Text(isNetwork ? '🔌' : '🙈', style: const TextStyle(fontSize: 64)),
            const SizedBox(height: 12),
            Text(isNetwork ? 'No signal at home' : 'The fridge door is stuck', style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 8),
            Text(message, textAlign: TextAlign.center, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
            const SizedBox(height: 22),
            FilledButton.icon(onPressed: onRetry, icon: const Icon(Icons.refresh), label: const Text('Try again')),
            if (onSettings != null) TextButton.icon(onPressed: onSettings, icon: const Icon(Icons.settings_ethernet), label: const Text('Change server address')),
          ]),
        ),
      );
}

class EmptyView extends StatelessWidget {
  final String emoji, title, subtitle;
  final Widget? action;
  const EmptyView({super.key, required this.emoji, required this.title, required this.subtitle, this.action});
  @override
  Widget build(BuildContext context) => Center(
        child: Padding(
          padding: const EdgeInsets.all(28),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            TweenAnimationBuilder<double>(
              tween: Tween(begin: 0, end: 1),
              duration: const Duration(milliseconds: 700),
              curve: Curves.elasticOut,
              builder: (_, t, child) => Transform.scale(scale: .4 + .6 * t, child: child),
              child: Text(emoji, style: const TextStyle(fontSize: 72)),
            ),
            const SizedBox(height: 10),
            Text(title, textAlign: TextAlign.center, style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 6),
            Text(subtitle, textAlign: TextAlign.center, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant, height: 1.4)),
            if (action != null) ...[const SizedBox(height: 18), action!],
          ]),
        ),
      );
}
