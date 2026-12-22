import '../widgets/press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/booking.dart';
import '../utils/app_theme.dart';
import '../utils/format.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/bookings_viewmodel.dart';
import '../viewmodels/explore_viewmodel.dart';
import '../viewmodels/queue_viewmodel.dart';
import '../widgets/common.dart';
import '../widgets/live_token_card.dart';
import '../widgets/ticket.dart';
import '../widgets/venue_card.dart';
import 'booking_details_screen.dart';
import 'provider_screen.dart';

/// Explore tab: greeting, search, category filter, live tokens, the next upcoming appointment and the provider list.
class HomeScreen extends StatefulWidget {
  final VoidCallback onOpenProfile;
  const HomeScreen({super.key, required this.onOpenProfile});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  // The typed text lives in a controller (UI); the search value itself is held by ExploreViewModel.
  late final _search = TextEditingController(text: context.read<ExploreViewModel>().query);

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final explore = context.watch<ExploreViewModel>();
    final bookings = context.watch<BookingsViewModel>();
    final queue = context.watch<QueueViewModel>();
    final user = context.watch<AuthViewModel>().user;
    final cs = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;

    final list = explore.filtered; // search + category filter are applied by the service
    final next = bookings.next; // the soonest upcoming appointment (the "Up next" ticket)

    return RefreshIndicator(
      onRefresh: () => explore.load(silent: true),
      child: CustomScrollView(slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(22, 16, 22, 0),
            child: Row(children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('HEY ${user?.firstName.toUpperCase() ?? ''}', style: QE.mono(size: 12, color: cs.primary, spacing: 1.8)),
                  const SizedBox(height: 4),
                  Text('Where to today?', style: tt.headlineMedium),
                ]),
              ),
              PressScale(
                onTap: widget.onOpenProfile,
                child: CircleAvatar(radius: 24, backgroundColor: cs.primary, child: Text(user?.initials ?? '?', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w900))),
              ),
            ]),
          ),
        ),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(22, 18, 22, 4),
            child: TextField(
              controller: _search,
              onChanged: explore.setQuery,
              decoration: InputDecoration(
                hintText: 'Search salons, repairs, tailors…',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: explore.query.isEmpty ? null : IconButton(tooltip: 'Clear search', icon: const Icon(Icons.close), onPressed: () { _search.clear(); explore.setQuery(''); }),
              ),
            ),
          ),
        ),
        // Category chips.
        SliverToBoxAdapter(
          child: SizedBox(
            height: 62,
            child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.fromLTRB(22, 10, 22, 10), children: [
              for (final c in ['All', ...explore.categories])
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: _CategoryChip(
                    label: c,
                    icon: c == 'All' ? Icons.apps_rounded : categoryIcon(c),
                    selected: explore.category == c,
                    onTap: () { HapticFeedback.selectionClick(); explore.setCategory(c); },
                  ),
                ),
            ]),
          ),
        ),
        // Live walk-in tokens.
        if (queue.live.isNotEmpty)
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(22, 8, 22, 0),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [const PulseDot(color: QE.coral, size: 7), Text('LIVE NOW', style: QE.mono(size: 12, color: QE.coral, spacing: 1.8))]),
                const SizedBox(height: 8),
                for (final t in queue.live) Padding(padding: const EdgeInsets.only(bottom: 10), child: LiveTokenCard(t)),
              ]),
            ),
          ),
        if (next != null)
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(22, 8, 22, 0),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('UP NEXT', style: QE.mono(size: 12, color: cs.onSurfaceVariant, spacing: 1.8)),
                const SizedBox(height: 8),
                _UpNextCard(next),
              ]),
            ),
          ),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(22, 22, 22, 10),
            child: Row(children: [
              Text('Near you', style: tt.titleLarge),
              const Spacer(),
              Text('${list.length} places', style: QE.mono(size: 12, color: cs.onSurfaceVariant, weight: FontWeight.w400)),
            ]),
          ),
        ),
        if (list.isEmpty)
          const SliverToBoxAdapter(child: SizedBox(height: 320, child: EmptyView(icon: Icons.search_off, title: 'Nothing found', subtitle: 'Try a different search or category.')))
        else
          SliverList.separated(
            itemCount: list.length,
            separatorBuilder: (_, _) => const SizedBox(height: 16),
            itemBuilder: (context, i) => Padding(
              padding: const EdgeInsets.symmetric(horizontal: 22),
              child: FadeSlideIn(
                index: i,
                child: VenueCard(venue: list[i], onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ProviderScreen(venueId: list[i].id)))),
              ),
            ),
          ),
        const SliverToBoxAdapter(child: SizedBox(height: 130)), // room for the floating nav bar
      ]),
    );
  }
}

class _CategoryChip extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;
  const _CategoryChip({required this.label, required this.icon, required this.selected, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return PressScale(
      selected: selected,
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOut,
        padding: const EdgeInsets.symmetric(horizontal: 14),
        decoration: BoxDecoration(
          color: selected ? cs.primary : cs.surfaceContainerLow,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: selected ? cs.primary : cs.outlineVariant, width: 1.5),
        ),
        child: Row(children: [
          Icon(icon, size: 18, color: selected ? Colors.white : cs.onSurface),
          const SizedBox(width: 7),
          Text(label, style: TextStyle(fontWeight: FontWeight.w800, color: selected ? Colors.white : cs.onSurface)),
        ]),
      ),
    );
  }
}

/// Compact cream ticket for the soonest upcoming appointment.
class _UpNextCard extends StatelessWidget {
  final Booking b;
  const _UpNextCard(this.b);
  @override
  Widget build(BuildContext context) => TicketCard(
        stubHeight: 64,
        elevation: 4,
        onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => BookingDetailsScreen(bookingId: b.id))),
        top: Padding(
          padding: const EdgeInsets.fromLTRB(18, 16, 18, 8),
          child: Row(children: [
            ClipRRect(borderRadius: BorderRadius.circular(14), child: Image.asset(b.photo, width: 56, height: 56, fit: BoxFit.cover, cacheWidth: 200)),
            const SizedBox(width: 14),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(b.providerName, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: QE.ink, fontWeight: FontWeight.w800, fontSize: 16)),
                const SizedBox(height: 2),
                Text(fmtWhen(b.start), style: QE.mono(size: 12.5, color: QE.ink)),
              ]),
            ),
            StatusPill(fmtCountdown(b.start).toUpperCase(), color: QE.violet),
          ]),
        ),
        stub: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 18),
          child: Row(children: [
            Text(b.reference, style: QE.mono(size: 13, color: QE.ink, spacing: 1.5)),
            const SizedBox(width: 14),
            Expanded(child: Barcode(data: b.reference, height: 26)),
          ]),
        ),
      );
}
