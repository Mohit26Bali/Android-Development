import 'press_scale.dart';
import 'package:material_ui/material_ui.dart';
import '../models/overview.dart';
import '../utils/app_theme.dart';
import '../utils/constants.dart';
import 'common.dart';

/// The signature visual of the request page: a conveyor-style tracker OPEN -> IN PROGRESS -> RESOLVED.
/// A bar fills toward the current station and a wrench marker rides along it. ON_HOLD is shown as a PAUSE badge on the
/// "in progress" station (the work is paused there), matching the state machine where hold sits between the two.
class StatusPipeline extends StatelessWidget {
  final String status;
  const StatusPipeline({super.key, required this.status});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    // 0 = OPEN, .5 = IN_PROGRESS / ON_HOLD, 1 = RESOLVED
    final target = switch (status) { 'OPEN' => 0.0, 'RESOLVED' => 1.0, _ => .5 };
    final color = statusColor(status);

    return LayoutBuilder(builder: (context, box) {
      const pad = 34.0; // keeps the end stations fully inside the widget
      final trackW = box.maxWidth - pad * 2;
      return SizedBox(
        height: 96,
        child: TweenAnimationBuilder<double>(
          tween: Tween(begin: 0, end: target),
          duration: const Duration(milliseconds: 900),
          curve: Curves.easeOutCubic,
          builder: (_, t, _) => Stack(clipBehavior: Clip.none, children: [
            // grey track
            Positioned(left: pad, right: pad, top: 22, child: Container(height: 8, decoration: BoxDecoration(color: cs.outlineVariant, borderRadius: BorderRadius.circular(4)))),
            // filled part
            Positioned(left: pad, top: 22, child: Container(width: trackW * t, height: 8, decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(4)))),
            // stations
            for (final (i, s) in ['OPEN', 'IN_PROGRESS', 'RESOLVED'].indexed)
              Positioned(
                left: pad + trackW * (i / 2) - 26,
                top: 0,
                width: 52,
                child: _Station(
                  label: statusLabel(s),
                  reached: t >= i / 2 - .001,
                  current: (status == s) || (s == 'IN_PROGRESS' && status == 'ON_HOLD'),
                  paused: s == 'IN_PROGRESS' && status == 'ON_HOLD',
                  color: s == 'IN_PROGRESS' && status == 'ON_HOLD' ? FX.onHold : statusColor(s),
                  icon: statusIcon(s),
                ),
              ),
            // the wrench marker riding the bar
            Positioned(
              left: pad + trackW * t - 12,
              top: 14,
              child: Container(
                width: 24, height: 24,
                decoration: BoxDecoration(color: FX.hazard, shape: BoxShape.circle, border: Border.all(color: FX.graphite, width: 2.5), boxShadow: const [BoxShadow(color: Colors.black26, blurRadius: 6)]),
                child: const Icon(Icons.build, size: 12, color: FX.graphite),
              ),
            ),
          ]),
        ),
      );
    });
  }
}

class _Station extends StatelessWidget {
  final String label;
  final bool reached, current, paused;
  final Color color;
  final IconData icon;
  const _Station({required this.label, required this.reached, required this.current, required this.paused, required this.color, required this.icon});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Column(children: [
      const SizedBox(height: 8),
      AnimatedContainer(
        duration: const Duration(milliseconds: 400),
        width: 28, height: 28,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: reached ? color : cs.surface,
          border: Border.all(color: reached ? color : cs.outline, width: 2.5),
          boxShadow: current ? [BoxShadow(color: color.withValues(alpha: .55), blurRadius: 14, spreadRadius: 2)] : null,
        ),
        child: Icon(paused ? Icons.pause : reached ? Icons.check : null, size: 16, color: Colors.white),
      ),
      const SizedBox(height: 26),
      Text(paused ? 'ON HOLD' : label, textAlign: TextAlign.center, maxLines: 1, style: FX.head(size: 13, color: reached ? cs.onSurface : cs.outline, spacing: .5)),
    ]);
  }
}

/// Dashboard bar: four proportional segments (OPEN / IN PROGRESS / ON HOLD / RESOLVED) with counts above them.
class PipelineBar extends StatelessWidget {
  final Overview summary;
  final void Function(String status)? onTap;
  const PipelineBar({super.key, required this.summary, this.onTap});

  @override
  Widget build(BuildContext context) {
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(children: [
        for (final s in statuses)
          Expanded(
            flex: 1, // equal columns keep the labels readable; the bar below carries the true proportions
            child: PressScale(
              onTap: onTap == null ? null : () => onTap!(s),
              child: Padding(
                padding: const EdgeInsets.only(right: 4),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  CountUp(summary.countFor(s), style: FX.head(size: 34, color: statusColor(s), spacing: 0)),
                  Text(statusLabel(s), maxLines: 1, overflow: TextOverflow.ellipsis, style: FX.mono(size: 9.5, color: Theme.of(context).colorScheme.onSurfaceVariant, spacing: .4)),
                ]),
              ),
            ),
          ),
      ]),
      const SizedBox(height: 8),
      TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: 1),
        duration: const Duration(milliseconds: 900),
        curve: Curves.easeOutCubic,
        builder: (_, t, _) => ClipRRect(
          borderRadius: BorderRadius.circular(8),
          child: SizedBox(
            height: 16,
            child: Row(children: [
              for (final s in statuses)
                if (summary.countFor(s) > 0)
                  Expanded(
                    flex: (summary.countFor(s) * 1000 * t).round().clamp(1, 100000),
                    child: Container(margin: const EdgeInsets.only(right: 2), color: statusColor(s)),
                  ),
              if (summary.total == 0) Expanded(child: Container(color: Theme.of(context).colorScheme.outlineVariant)),
            ]),
          ),
        ),
      ),
    ]);
  }
}
