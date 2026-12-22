import '../widgets/press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/booking.dart';
import '../utils/app_theme.dart';
import '../utils/format.dart';
import '../viewmodels/bookings_viewmodel.dart';
import '../viewmodels/queue_viewmodel.dart';
import '../widgets/common.dart';
import '../widgets/live_token_card.dart';
import '../widgets/ticket.dart';
import 'booking_details_screen.dart';

/// "My tickets": live walk-in tokens on top, then bookings split into Upcoming / Past / Cancelled.
class TicketsScreen extends StatefulWidget {
  final VoidCallback onExplore;
  const TicketsScreen({super.key, required this.onExplore});
  @override
  State<TicketsScreen> createState() => _TicketsScreenState();
}

class _TicketsScreenState extends State<TicketsScreen> {
  int _tab = 0; // 0 upcoming, 1 past, 2 cancelled

  @override
  Widget build(BuildContext context) {
    final bookings = context.watch<BookingsViewModel>();
    final queue = context.watch<QueueViewModel>();
    final cs = Theme.of(context).colorScheme;
    // The tabs' contents are sorted by BookingService.
    final upcoming = bookings.upcoming;
    final past = bookings.past;
    final cancelled = bookings.cancelled;
    final lists = [upcoming, past, cancelled];
    final shown = lists[_tab];

    return RefreshIndicator(
      onRefresh: () async {
        await bookings.load();
        await queue.load();
      },
      child: CustomScrollView(slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(22, 18, 22, 0),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('YOUR WALLET', style: QE.mono(size: 12, color: cs.primary, spacing: 1.8)),
              const SizedBox(height: 4),
              Text('My tickets', style: Theme.of(context).textTheme.headlineMedium),
              const SizedBox(height: 16),
              if (queue.live.isNotEmpty) ...[
                Row(children: [const PulseDot(color: QE.coral, size: 7), Text('LIVE QUEUE', style: QE.mono(size: 12, color: QE.coral, spacing: 1.8))]),
                const SizedBox(height: 8),
                for (final t in queue.live) Padding(padding: const EdgeInsets.only(bottom: 10), child: LiveTokenCard(t)),
                const SizedBox(height: 8),
              ],
              _Segments(
                labels: const ['Upcoming', 'Past', 'Cancelled'],
                counts: [upcoming.length, past.length, cancelled.length],
                index: _tab,
                onChanged: (i) { HapticFeedback.selectionClick(); setState(() => _tab = i); },
              ),
              const SizedBox(height: 16),
            ]),
          ),
        ),
        if (shown.isEmpty)
          SliverToBoxAdapter(
            child: SizedBox(
              height: 340,
              child: EmptyView(
                icon: _tab == 0 ? Icons.confirmation_number_outlined : _tab == 1 ? Icons.history : Icons.event_busy,
                title: _tab == 0 ? 'No upcoming tickets' : _tab == 1 ? 'No past appointments' : 'Nothing cancelled',
                subtitle: _tab == 0 ? 'Book a slot or join a queue and your tickets will live here.' : _tab == 1 ? 'Completed appointments show up here.' : 'Cancelled bookings are kept here for reference.',
                action: _tab == 0 ? FilledButton(style: FilledButton.styleFrom(minimumSize: const Size(190, 50)), onPressed: widget.onExplore, child: const Text('EXPLORE')) : null,
              ),
            ),
          )
        else
          SliverList.separated(
            itemCount: shown.length,
            separatorBuilder: (_, _) => const SizedBox(height: 18),
            itemBuilder: (context, i) => Padding(
              padding: const EdgeInsets.symmetric(horizontal: 22),
              child: FadeSlideIn(index: i, child: _TicketRow(shown[i])),
            ),
          ),
        const SliverToBoxAdapter(child: SizedBox(height: 130)),
      ]),
    );
  }
}

/// Segmented control with live counts and a sliding highlight.
class _Segments extends StatelessWidget {
  final List<String> labels;
  final List<int> counts;
  final int index;
  final ValueChanged<int> onChanged;
  const _Segments({required this.labels, required this.counts, required this.index, required this.onChanged});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Container(
      height: 52,
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(color: cs.surfaceContainerHigh, borderRadius: BorderRadius.circular(20)),
      child: Stack(children: [
        AnimatedAlign(
          duration: const Duration(milliseconds: 260),
          curve: Curves.easeOutBack,
          alignment: Alignment(-1 + index * 1.0, 0),
          child: FractionallySizedBox(widthFactor: 1 / labels.length, child: Container(decoration: BoxDecoration(color: cs.primary, borderRadius: BorderRadius.circular(16)))),
        ),
        Row(children: [
          for (var i = 0; i < labels.length; i++)
            Expanded(
              child: PressScale(
                behavior: HitTestBehavior.opaque,
                onTap: () => onChanged(i),
                child: Center(
                  child: Text('${labels[i]}  ${counts[i]}', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 12.5, letterSpacing: .3, color: index == i ? Colors.white : cs.onSurface)),
                ),
              ),
            ),
        ]),
      ]),
    );
  }
}

/// One booking as a compact ticket: provider, when, status; the stub holds the reference and a barcode.
class _TicketRow extends StatelessWidget {
  final Booking b;
  const _TicketRow(this.b);
  @override
  Widget build(BuildContext context) {
    final (status, color) = b.cancelled ? ('CANCELLED', QE.coral) : b.past ? ('COMPLETED', const Color(0xFF8A86A8)) : (fmtCountdown(b.start).toUpperCase(), QE.violet);
    final dim = b.cancelled || b.past;
    return Opacity(
      opacity: dim ? .78 : 1,
      child: TicketCard(
        stubHeight: 76,
        elevation: dim ? 2 : 5,
        onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => BookingDetailsScreen(bookingId: b.id))),
        top: Padding(
          padding: const EdgeInsets.fromLTRB(18, 18, 18, 6),
          child: Row(children: [
            ClipRRect(borderRadius: BorderRadius.circular(16), child: Image.asset(b.photo, width: 62, height: 62, fit: BoxFit.cover, cacheWidth: 220)),
            const SizedBox(width: 14),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(b.providerName, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: QE.ink, fontWeight: FontWeight.w900, fontSize: 16.5)),
                const SizedBox(height: 3),
                Text(fmtWhen(b.start), style: QE.mono(size: 12.5, color: QE.ink)),
                const SizedBox(height: 6),
                StatusPill(status, color: color),
              ]),
            ),
            const Icon(Icons.chevron_right, color: QE.ink),
          ]),
        ),
        stub: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 18),
          child: Row(children: [
            Text(b.reference, style: QE.mono(size: 13, color: QE.ink, spacing: 1.5)),
            const SizedBox(width: 14),
            Expanded(child: Barcode(data: b.reference, height: 28, color: b.cancelled ? QE.ink.withValues(alpha: .3) : QE.ink)),
          ]),
        ),
      ),
    );
  }
}
