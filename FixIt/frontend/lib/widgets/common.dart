import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import '../models/repair_request.dart';
import '../utils/app_theme.dart';
import '../utils/constants.dart';
import '../utils/format.dart';

// Shared building blocks: colours/icons per status, priority and category; hazard stripes; work-order cards;
// loading / error / empty states.

Color statusColor(String s) => switch (s) {
      'OPEN' => FX.open,
      'IN_PROGRESS' => FX.inProgress,
      'ON_HOLD' => FX.onHold,
      _ => FX.resolved,
    };

IconData statusIcon(String s) => switch (s) {
      'OPEN' => Icons.report_gmailerrorred_rounded,
      'IN_PROGRESS' => Icons.build_circle_outlined,
      'ON_HOLD' => Icons.pause_circle_outline,
      _ => Icons.check_circle_outline,
    };

Color priorityColor(String p) => switch (p) { 'HIGH' => FX.high, 'MEDIUM' => FX.medium, _ => FX.low };

IconData categoryIcon(String c) => switch (c) {
      'Plumbing' => Icons.plumbing,
      'Electrical' => Icons.electrical_services,
      'Appliance' => Icons.local_laundry_service_outlined,
      'Carpentry' => Icons.carpenter,
      'Painting' => Icons.format_paint_outlined,
      'Pest Control' => Icons.pest_control,
      'Air Conditioning' => Icons.ac_unit,
      'Cleaning' => Icons.cleaning_services_outlined,
      _ => Icons.handyman_outlined,
    };

/// A strip of diagonal hazard-tape (yellow and graphite). With [animate] the stripes slowly march sideways.
class HazardStripe extends StatefulWidget {
  final double height;
  final bool animate;
  final double stripeWidth;
  const HazardStripe({super.key, this.height = 10, this.animate = false, this.stripeWidth = 14});
  @override
  State<HazardStripe> createState() => _HazardStripeState();
}

class _HazardStripeState extends State<HazardStripe> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(seconds: 3));
  @override
  void initState() {
    super.initState();
    if (widget.animate) _c.repeat();
  }

  @override
  void dispose() { _c.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
        animation: _c,
        builder: (_, _) => CustomPaint(size: Size(double.infinity, widget.height), painter: _StripePainter(widget.stripeWidth, _c.value)),
      );
}

class _StripePainter extends CustomPainter {
  final double w;
  final double phase;
  _StripePainter(this.w, this.phase);
  @override
  void paint(Canvas canvas, Size size) {
    canvas.clipRect(Offset.zero & size);
    canvas.drawRect(Offset.zero & size, Paint()..color = FX.hazard);
    final dark = Paint()..color = FX.graphite;
    final step = w * 2;
    // Parallelograms slanted at 45 degrees; `phase` slides them by one period so the loop is seamless.
    for (double x = -size.height - step + phase * step; x < size.width + size.height; x += step) {
      canvas.drawPath(Path()..moveTo(x, size.height)..lineTo(x + w, size.height)..lineTo(x + w + size.height, 0)..lineTo(x + size.height, 0)..close(), dark);
    }
  }

  @override
  bool shouldRepaint(_StripePainter old) => old.phase != phase || old.w != w;
}

/// Fades and slides a child up when it first appears. Higher [index] = slightly slower, so lists cascade in.
class FadeSlideIn extends StatelessWidget {
  final int index;
  final Widget child;
  const FadeSlideIn({super.key, required this.index, required this.child});
  @override
  Widget build(BuildContext context) => MediaQuery.disableAnimationsOf(context) ? child : TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: 1),
        duration: Duration(milliseconds: 360 + math.min(index, 8) * 80),
        curve: Curves.easeOutCubic,
        builder: (_, t, c) => Opacity(opacity: t, child: Transform.translate(offset: Offset(0, 26 * (1 - t)), child: c)),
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
        duration: const Duration(milliseconds: 750),
        curve: Curves.easeOutCubic,
        builder: (_, v, _) => Text('$v', style: style),
      );
}

/// Small solid label for a status ("IN PROGRESS").
class StatusChip extends StatelessWidget {
  final String status;
  final bool large;
  const StatusChip(this.status, {super.key, this.large = false});
  @override
  Widget build(BuildContext context) {
    final c = statusColor(status);
    return Container(
      padding: EdgeInsets.symmetric(horizontal: large ? 12 : 9, vertical: large ? 6 : 3),
      decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(8)),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(statusIcon(status), size: large ? 18 : 14, color: Colors.white),
        const SizedBox(width: 5),
        Text(statusLabel(status), style: FX.head(size: large ? 17 : 13.5, color: Colors.white, spacing: .8)),
      ]),
    );
  }
}

/// Priority flag: coloured outline with up-arrows (more arrows = more urgent).
class PriorityTag extends StatelessWidget {
  final String priority;
  const PriorityTag(this.priority, {super.key});
  @override
  Widget build(BuildContext context) {
    final c = priorityColor(priority);
    final icon = priority == 'HIGH' ? Icons.keyboard_double_arrow_up : priority == 'MEDIUM' ? Icons.keyboard_arrow_up : Icons.keyboard_arrow_down;
    return Container(
      padding: const EdgeInsets.fromLTRB(5, 2, 8, 2),
      decoration: BoxDecoration(border: Border.all(color: c, width: 1.6), borderRadius: BorderRadius.circular(8)),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(icon, size: 16, color: c),
        Text(priority, style: FX.head(size: 13.5, color: c, spacing: .8)),
      ]),
    );
  }
}

/// SLA clock: green/amber while time remains, red "Overdue by ..." when breached. Resolved requests show whether the target was met.
class SlaBadge extends StatelessWidget {
  final RepairRequest r;
  const SlaBadge(this.r, {super.key});
  @override
  Widget build(BuildContext context) {
    if (r.resolved) {
      final ok = !r.slaBreached;
      return _pill(ok ? 'SLA MET' : 'SLA MISSED', ok ? FX.resolved : FX.high, ok ? Icons.verified_outlined : Icons.timer_off_outlined);
    }
    final left = r.slaDueAt.difference(DateTime.now());
    final color = r.slaBreached ? FX.high : left.inHours < 6 ? FX.medium : FX.resolved;
    return _pill(fmtSla(r.slaDueAt), color, r.slaBreached ? Icons.warning_amber_rounded : Icons.timer_outlined);
  }

  Widget _pill(String text, Color c, IconData icon) => Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(icon, size: 15, color: c),
        const SizedBox(width: 3),
        Text(text.toUpperCase(), style: FX.mono(size: 10.5, color: c, spacing: .3)),
      ]);
}

/// The main list item: a work-order card with a status-coloured rail, category photo, code, tags and a footer.
class WorkOrderCard extends StatelessWidget {
  final RepairRequest r;
  final VoidCallback onTap;
  final bool showResident; // technicians see who reported it
  const WorkOrderCard({super.key, required this.r, required this.onTap, this.showResident = false});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final sc = statusColor(r.status);
    return Material(
      color: cs.surfaceContainerLow,
      borderRadius: BorderRadius.circular(18),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Container(
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(18), border: Border.all(color: cs.outlineVariant, width: 1.5)),
          child: IntrinsicHeight(
            child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Container(width: 7, color: sc), // the status rail
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(12, 12, 12, 12),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Text(r.code, style: FX.mono(size: 12, color: cs.onSurfaceVariant, spacing: .8)),
                      const SizedBox(width: 8),
                      PriorityTag(r.priority),
                      const Spacer(),
                      SlaBadge(r),
                    ]),
                    const SizedBox(height: 10),
                    Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Hero(
                        tag: 'photo-${r.id}',
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(12),
                          child: Stack(children: [
                            Image.asset(r.photo, width: 62, height: 62, fit: BoxFit.cover, cacheWidth: 200),
                            Positioned(
                              right: 0, bottom: 0,
                              child: Container(padding: const EdgeInsets.all(3), decoration: const BoxDecoration(color: FX.graphite, borderRadius: BorderRadius.only(topLeft: Radius.circular(8))), child: Icon(categoryIcon(r.category), size: 13, color: FX.hazard)),
                            ),
                          ]),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text(r.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: FX.head(size: 21, color: cs.onSurface, spacing: .2)),
                          const SizedBox(height: 3),
                          Text('${r.category}  ·  ${r.location}', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w600, fontSize: 13)),
                        ]),
                      ),
                    ]),
                    const SizedBox(height: 10),
                    Row(children: [
                      StatusChip(r.status),
                      const Spacer(),
                      Flexible(child: Text(showResident ? '${r.residentName} · ${r.residentFlat}' : fmtAgo(r.createdAt), maxLines: 1, overflow: TextOverflow.ellipsis, style: FX.mono(size: 11, color: cs.onSurfaceVariant, weight: FontWeight.w400))),
                    ]),
                  ]),
                ),
              ),
            ]),
          ),
        ),
      ),
    );
  }
}

/// Pulsing grey placeholders for the first load.
class SkeletonList extends StatefulWidget {
  final int count;
  final double height;
  const SkeletonList({super.key, this.count = 4, this.height = 150});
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
        itemBuilder: (_, _) => Container(height: widget.height, decoration: BoxDecoration(color: base, borderRadius: BorderRadius.circular(18))),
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
        padding: const EdgeInsets.all(28),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          _Framed(icon: isNetwork ? Icons.wifi_off_rounded : Icons.error_outline, color: FX.high),
          const SizedBox(height: 20),
          Text(isNetwork ? 'NO CONNECTION' : 'SOMETHING BROKE', style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 8),
          Text(message, textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant)),
          const SizedBox(height: 22),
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
          padding: const EdgeInsets.all(28),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            _Framed(icon: icon, color: FX.hazardDeep),
            const SizedBox(height: 20),
            Text(title.toUpperCase(), textAlign: TextAlign.center, style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 8),
            Text(subtitle, textAlign: TextAlign.center, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
            if (action != null) ...[const SizedBox(height: 20), action!],
          ]),
        ),
      );
}

/// Icon in a hazard-taped square: the empty/error illustration.
class _Framed extends StatelessWidget {
  final IconData icon;
  final Color color;
  const _Framed({required this.icon, required this.color});
  @override
  Widget build(BuildContext context) => ClipRRect(
        borderRadius: BorderRadius.circular(22),
        child: Container(
          width: 104, height: 104,
          color: color.withValues(alpha: .12),
          child: Column(children: [
            const HazardStripe(height: 9, stripeWidth: 10),
            Expanded(child: Center(child: Icon(icon, size: 44, color: color))),
            const HazardStripe(height: 9, stripeWidth: 10),
          ]),
        ),
      );
}
