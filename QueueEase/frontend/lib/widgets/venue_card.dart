import 'package:material_ui/material_ui.dart';
import '../models/venue.dart';
import '../utils/app_theme.dart';
import '../utils/format.dart';
import 'common.dart';

/// A provider card: photo header with category + rating, and two LIVE chips underneath:
/// the next free appointment and the current walk-in queue. The photo is a Hero so it flies into the detail page.
class VenueCard extends StatelessWidget {
  final Venue venue;
  final VoidCallback onTap;
  const VenueCard({super.key, required this.venue, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final v = venue;
    return Material(
      color: cs.surfaceContainerLow,
      borderRadius: BorderRadius.circular(28),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Container(
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(28), border: Border.all(color: cs.outlineVariant)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            SizedBox(
              height: 168,
              child: Stack(fit: StackFit.expand, children: [
                Hero(tag: 'venue-${v.id}', child: Image.asset(v.photo, fit: BoxFit.cover, cacheWidth: 900)),
                const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment(0, -.1), end: Alignment.bottomCenter, colors: [Color(0x00000000), Color(0xCC12112B)]))),
                Positioned(
                  top: 12, left: 12,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                    decoration: BoxDecoration(color: QE.ink.withValues(alpha: .72), borderRadius: BorderRadius.circular(20)),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      Icon(categoryIcon(v.category), size: 14, color: Colors.white),
                      const SizedBox(width: 6),
                      Text(v.category.toUpperCase(), style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800, letterSpacing: .8)),
                    ]),
                  ),
                ),
                Positioned(
                  top: 12, right: 12,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
                    decoration: BoxDecoration(color: QE.cream, borderRadius: BorderRadius.circular(20)),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      const Icon(Icons.star_rounded, size: 15, color: QE.amber),
                      const SizedBox(width: 3),
                      Text(v.rating.toStringAsFixed(1), style: QE.mono(size: 12, color: QE.ink)),
                    ]),
                  ),
                ),
                Positioned(
                  left: 16, right: 16, bottom: 12,
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                    Text(v.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: tt.titleLarge?.copyWith(color: Colors.white, fontSize: 21)),
                    const SizedBox(height: 2),
                    Text('${v.area}  ·  from ₹${v.fee}', style: const TextStyle(color: Colors.white70, fontWeight: FontWeight.w600)),
                  ]),
                ),
              ]),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 12, 14, 14),
              child: Row(children: [
                Expanded(
                  child: _LiveChip(
                    label: 'NEXT SLOT',
                    value: v.nextAvailable == null ? 'Fully booked' : fmtWhen(v.nextAvailable!),
                    color: v.nextAvailable == null ? cs.outline : QE.mint,
                    dot: false,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _LiveChip(
                    label: 'WALK-IN QUEUE',
                    value: v.queueWaiting == 0 ? 'No wait' : '${v.queueWaiting} waiting · ${fmtMinutes(v.queueWaitMinutes)}',
                    color: v.queueWaiting > 5 ? QE.coral : QE.amber,
                    dot: v.queueWaiting > 0,
                  ),
                ),
              ]),
            ),
          ]),
        ),
      ),
    );
  }
}

class _LiveChip extends StatelessWidget {
  final String label, value;
  final Color color;
  final bool dot;
  const _LiveChip({required this.label, required this.value, required this.color, required this.dot});
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.fromLTRB(12, 9, 10, 9),
        decoration: BoxDecoration(color: color.withValues(alpha: .12), borderRadius: BorderRadius.circular(16)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            if (dot) ...[PulseDot(color: color, size: 6), const SizedBox(width: 2)],
            Flexible(child: Text(label, style: TextStyle(color: color, fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: .9))),
          ]),
          const SizedBox(height: 3),
          Text(value, maxLines: 1, overflow: TextOverflow.ellipsis, style: QE.mono(size: 11.5, color: Theme.of(context).colorScheme.onSurface)),
        ]),
      );
}
