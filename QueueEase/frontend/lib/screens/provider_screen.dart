import '../widgets/press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../models/slots_of_day.dart';
import '../models/booking.dart';
import '../models/slot.dart';
import '../models/venue.dart';
import '../utils/app_theme.dart';
import '../utils/format.dart';
import '../viewmodels/view_model_factory.dart';
import '../viewmodels/explore_viewmodel.dart';
import '../viewmodels/queue_viewmodel.dart';
import '../viewmodels/venue_viewmodel.dart';
import '../widgets/common.dart';
import 'booking_sheet.dart';
import 'confirmation_screen.dart';
import 'token_screen.dart';

/// Provider detail: parallax photo, info, then two modes switched by a pill:
///  - BOOK A SLOT: 14-day date strip + slot grid (Morning / Afternoon / Evening) + sticky "Continue" bar
///  - WALK-IN QUEUE: live "now serving" counter and a one-tap "Take a token"
/// The page creates its own [VenueViewModel] (selected day, slots, selected slot, queue counter and its poll timer);
/// the widgets below only draw that state.
class ProviderScreen extends StatelessWidget {
  final int venueId;
  const ProviderScreen({super.key, required this.venueId});

  @override
  Widget build(BuildContext context) => ChangeNotifierProvider(
        create: (_) => context.read<ViewModelFactory>().venue(context.read<ExploreViewModel>(), context.read<QueueViewModel>(), venueId),
        child: const _ProviderBody(),
      );
}

class _ProviderBody extends StatelessWidget {
  const _ProviderBody();

  /// "Continue" on the sticky bar: opens the booking sheet, then shows the confirmation, or reloads the day when the slot was taken.
  Future<void> _continue(BuildContext context, VenueViewModel vm, Venue v) async {
    final slot = vm.selected!;
    HapticFeedback.mediumImpact();
    final result = await showBookingSheet(context, venue: v, slot: slot);
    if (!context.mounted) return;
    if (result == SheetResult.slotTaken) {
      vm.loadDay(); // someone else grabbed it first: refresh the grid so the slot now shows as taken
    } else if (result is Booking) {
      await Navigator.pushReplacement(context, PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 500),
        pageBuilder: (_, a, _) => FadeTransition(opacity: a, child: ConfirmationScreen(booking: result)),
      ));
    }
  }

  Future<void> _takeToken(BuildContext context, VenueViewModel vm) async {
    final messenger = ScaffoldMessenger.of(context);
    HapticFeedback.heavyImpact();
    final outcome = await vm.takeToken();
    if (!context.mounted) return;
    if (outcome.token != null) {
      Navigator.push(context, MaterialPageRoute(builder: (_) => TokenScreen(tokenId: outcome.token!.id)));
    } else if (outcome.message != null) {
      messenger.showSnackBar(SnackBar(content: Text(outcome.message!)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<VenueViewModel>();
    final v = vm.venue;
    if (v == null) return const Scaffold(body: Center(child: CircularProgressIndicator()));
    final cs = Theme.of(context).colorScheme;
    return Scaffold(
      bottomNavigationBar: AnimatedSize(
        duration: const Duration(milliseconds: 260),
        curve: Curves.easeOutCubic,
        child: vm.mode == 0 && vm.selected != null ? _BookBar(slot: vm.selected!, venue: v, onContinue: () => _continue(context, vm, v)) : const SizedBox(width: double.infinity),
      ),
      body: CustomScrollView(slivers: [
        SliverAppBar(
          expandedHeight: 270,
          pinned: true,
          backgroundColor: QE.ink,
          foregroundColor: Colors.white,
          flexibleSpace: FlexibleSpaceBar(
            collapseMode: CollapseMode.parallax,
            titlePadding: const EdgeInsetsDirectional.only(start: 56, bottom: 14, end: 16),
            title: Text(v.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontFamily: QE.display, fontSize: 17, color: Colors.white)),
            background: Stack(fit: StackFit.expand, children: [
              Hero(tag: 'venue-${v.id}', child: Image.asset(v.photo, fit: BoxFit.cover)),
              const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x55000000), Color(0xDD12112B)]))),
              Positioned(
                left: 20, bottom: 56,
                child: Row(children: [
                  _Pill(icon: categoryIcon(v.category), text: v.category.toUpperCase(), bg: QE.violet, fg: Colors.white),
                  const SizedBox(width: 8),
                  _Pill(icon: Icons.star_rounded, text: '${v.rating.toStringAsFixed(1)}  (${v.reviewCount})', bg: QE.cream, fg: QE.ink, iconColor: QE.amber),
                ]),
              ),
            ]),
          ),
        ),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(22, 18, 22, 0),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(v.description, style: TextStyle(color: cs.onSurfaceVariant, height: 1.45, fontSize: 15)),
              const SizedBox(height: 16),
              Row(children: [
                Expanded(child: _InfoTile(icon: Icons.schedule, label: 'OPEN', value: '${_hour(v.openHour)} – ${_hour(v.closeHour)}')),
                const SizedBox(width: 10),
                Expanded(child: _InfoTile(icon: Icons.timer_outlined, label: 'PER SLOT', value: '${v.durationMinutes} min')),
                const SizedBox(width: 10),
                Expanded(child: _InfoTile(icon: Icons.currency_rupee, label: 'FROM', value: '₹${v.fee}')),
              ]),
              const SizedBox(height: 10),
              // Tap to copy the address (handy for maps).
              InkWell(
                borderRadius: BorderRadius.circular(16),
                onTap: () {
                  Clipboard.setData(ClipboardData(text: v.address));
                  HapticFeedback.selectionClick();
                  ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Address copied')));
                },
                child: Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(border: Border.all(color: cs.outlineVariant), borderRadius: BorderRadius.circular(16)),
                  child: Row(children: [
                    Icon(Icons.place_outlined, color: cs.primary),
                    const SizedBox(width: 10),
                    Expanded(child: Text(v.address, style: const TextStyle(fontWeight: FontWeight.w600))),
                    Icon(Icons.copy_rounded, size: 18, color: cs.onSurfaceVariant),
                  ]),
                ),
              ),
              const SizedBox(height: 22),
              _ModeSwitch(mode: vm.mode, onChanged: (m) { HapticFeedback.selectionClick(); vm.setMode(m); }),
              const SizedBox(height: 18),
            ]),
          ),
        ),
        if (vm.mode == 0) ..._bookSection(context, vm, cs) else SliverToBoxAdapter(child: _queueSection(context, vm, cs)),
        const SliverToBoxAdapter(child: SizedBox(height: 40)),
      ]),
    );
  }

  String _hour(int h) => DateFormat('h a').format(DateTime(2000, 1, 1, h));

  // ------------------------------------------------------------ BOOK A SLOT
  List<Widget> _bookSection(BuildContext context, VenueViewModel vm, ColorScheme cs) => [
        SliverToBoxAdapter(
          child: SizedBox(
            height: 92,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 22),
              itemCount: vm.daysAhead,
              separatorBuilder: (_, _) => const SizedBox(width: 10),
              itemBuilder: (_, i) => _DayCell(date: vm.dateAt(i), today: i == 0, selected: i == vm.dayIndex, onTap: () { HapticFeedback.selectionClick(); vm.selectDay(i); }),
            ),
          ),
        ),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(22, 18, 22, 0),
            child: _slotsArea(context, vm, cs),
          ),
        ),
      ];

  Widget _slotsArea(BuildContext context, VenueViewModel vm, ColorScheme cs) {
    final day = vm.day;
    if (vm.dayError != null) return Padding(padding: const EdgeInsets.symmetric(vertical: 24), child: ErrorView(message: vm.dayError!.message, isNetwork: vm.dayError!.isNetwork, onRetry: vm.loadDay));
    if (day == null) return const _SlotSkeleton();
    if (day.isEmpty || day.fullyBooked) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 16),
        child: EmptyView(
          icon: Icons.event_busy,
          title: day.isEmpty ? 'Closed for the day' : 'Fully booked',
          subtitle: day.isEmpty ? 'No slots are left today. Try tomorrow.' : 'Every slot on this day is taken.',
          action: vm.canGoNextDay ? FilledButton(style: FilledButton.styleFrom(minimumSize: const Size(190, 50)), onPressed: vm.nextDay, child: const Text('TRY NEXT DAY')) : null,
        ),
      );
    }
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(children: [
        Text('${day.free} of ${day.visible.length} slots free', style: QE.mono(size: 12, color: cs.onSurfaceVariant, weight: FontWeight.w400)),
        const Spacer(),
        const _Legend(color: QE.mint, label: 'Free'),
        const SizedBox(width: 12),
        _Legend(color: cs.outline, label: 'Taken'),
      ]),
      const SizedBox(height: 12),
      for (final (label, icon, part) in <(String, IconData, DayPart)>[
        ('MORNING', Icons.wb_sunny_outlined, DayPart.morning),
        ('AFTERNOON', Icons.wb_twilight, DayPart.afternoon),
        ('EVENING', Icons.nights_stay_outlined, DayPart.evening),
      ])
        if (day.part(part).isNotEmpty) ...[
          Padding(
            padding: const EdgeInsets.only(top: 10, bottom: 8),
            child: Row(children: [Icon(icon, size: 16, color: cs.onSurfaceVariant), const SizedBox(width: 6), Text(label, style: QE.mono(size: 11.5, color: cs.onSurfaceVariant, spacing: 1.6))]),
          ),
          Wrap(spacing: 10, runSpacing: 10, children: [
            for (final Slot s in day.part(part))
              _SlotChip(
                slot: s,
                selected: vm.selected?.id == s.id,
                onTap: s.available ? () { HapticFeedback.selectionClick(); vm.toggleSlot(s); } : null,
              ),
          ]),
        ],
    ]);
  }

  // ------------------------------------------------------------ WALK-IN QUEUE
  Widget _queueSection(BuildContext context, VenueViewModel vm, ColorScheme cs) {
    final q = vm.queue;
    final mine = vm.myToken;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 22),
      child: Column(children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.fromLTRB(20, 22, 20, 20),
          decoration: BoxDecoration(
            gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [QE.inkSoft, QE.ink]),
            borderRadius: BorderRadius.circular(30),
            border: Border.all(color: QE.violet.withValues(alpha: .5), width: 1.5),
          ),
          child: Column(children: [
            Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              const PulseDot(color: QE.mint, size: 7),
              Text('NOW SERVING', style: QE.mono(size: 12, color: Colors.white70, spacing: 2.4)),
            ]),
            const SizedBox(height: 6),
            q == null
                ? const SizedBox(height: 96, child: Center(child: CircularProgressIndicator()))
                : RollingNumber(q.nowServing, style: const TextStyle(fontFamily: QE.display, fontSize: 92, height: 1.05, color: Colors.white)),
            const SizedBox(height: 14),
            Row(children: [
              Expanded(child: _QueueStat(label: 'WAITING', value: q == null ? '–' : '${q.waiting}')),
              Container(width: 1, height: 34, color: Colors.white24),
              Expanded(child: _QueueStat(label: 'EST. WAIT', value: q == null ? '–' : (q.waiting == 0 ? 'None' : fmtMinutes(q.waitMinutes)))),
              Container(width: 1, height: 34, color: Colors.white24),
              Expanded(child: _QueueStat(label: 'LAST TOKEN', value: q == null ? '–' : '#${q.lastIssued}')),
            ]),
          ]),
        ),
        const SizedBox(height: 16),
        if (mine != null)
          OutlinedButton.icon(
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => TokenScreen(tokenId: mine.id))),
            icon: const Icon(Icons.confirmation_number_outlined),
            label: Text('VIEW MY TOKEN  #${mine.tokenNumber}'),
          )
        else
          FilledButton.icon(
            style: FilledButton.styleFrom(backgroundColor: QE.coral),
            onPressed: () => _takeToken(context, vm),
            icon: const Icon(Icons.confirmation_number),
            label: const Text('TAKE A TOKEN'),
          ),
        const SizedBox(height: 12),
        Text('Walk-ins are served in order. Take a token and come when your turn is near. No need to stand in line.',
            textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant, fontSize: 13, height: 1.4)),
      ]),
    );
  }
}

// ======================================================================= small widgets

class _Pill extends StatelessWidget {
  final IconData icon;
  final String text;
  final Color bg, fg;
  final Color? iconColor;
  const _Pill({required this.icon, required this.text, required this.bg, required this.fg, this.iconColor});
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(20)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 15, color: iconColor ?? fg),
          const SizedBox(width: 5),
          Text(text, style: TextStyle(color: fg, fontSize: 11.5, fontWeight: FontWeight.w800, letterSpacing: .6)),
        ]),
      );
}

class _InfoTile extends StatelessWidget {
  final IconData icon;
  final String label, value;
  const _InfoTile({required this.icon, required this.label, required this.value});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: cs.surfaceContainerLow, borderRadius: BorderRadius.circular(18), border: Border.all(color: cs.outlineVariant)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Icon(icon, size: 18, color: cs.primary),
        const SizedBox(height: 8),
        Text(label, style: QE.mono(size: 9.5, color: cs.onSurfaceVariant, spacing: 1.2)),
        const SizedBox(height: 2),
        FittedBox(fit: BoxFit.scaleDown, alignment: Alignment.centerLeft, child: Text(value, style: QE.mono(size: 13))),
      ]),
    );
  }
}

/// The two-way switch with a sliding indicator.
class _ModeSwitch extends StatelessWidget {
  final int mode;
  final ValueChanged<int> onChanged;
  const _ModeSwitch({required this.mode, required this.onChanged});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Container(
      height: 58,
      padding: const EdgeInsets.all(5),
      decoration: BoxDecoration(color: cs.surfaceContainerHigh, borderRadius: BorderRadius.circular(22)),
      child: Stack(children: [
        AnimatedAlign(
          duration: const Duration(milliseconds: 280),
          curve: Curves.easeOutBack,
          alignment: mode == 0 ? Alignment.centerLeft : Alignment.centerRight,
          child: FractionallySizedBox(widthFactor: .5, child: Container(decoration: BoxDecoration(color: cs.primary, borderRadius: BorderRadius.circular(18)))),
        ),
        Row(children: [
          for (final (i, icon, label) in [(0, Icons.event_available, 'BOOK A SLOT'), (1, Icons.groups_2_outlined, 'WALK-IN QUEUE')])
            Expanded(
              child: PressScale(
                behavior: HitTestBehavior.opaque,
                onTap: () => onChanged(i),
                child: Center(
                  child: Row(mainAxisSize: MainAxisSize.min, children: [
                    Icon(icon, size: 18, color: mode == i ? Colors.white : cs.onSurface),
                    const SizedBox(width: 6),
                    Text(label, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, letterSpacing: .6, color: mode == i ? Colors.white : cs.onSurface)),
                  ]),
                ),
              ),
            ),
        ]),
      ]),
    );
  }
}

class _DayCell extends StatelessWidget {
  final DateTime date;
  final bool today, selected;
  final VoidCallback onTap;
  const _DayCell({required this.date, required this.today, required this.selected, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final fg = selected ? Colors.white : cs.onSurface;
    return PressScale(
      selected: selected,
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 240),
        curve: Curves.easeOut,
        width: 64,
        transform: Matrix4.translationValues(0, selected ? -4 : 0, 0),
        decoration: BoxDecoration(
          color: selected ? cs.primary : cs.surfaceContainerLow,
          borderRadius: BorderRadius.circular(22),
          border: Border.all(color: selected ? cs.primary : cs.outlineVariant, width: 1.5),
          boxShadow: selected ? [BoxShadow(color: cs.primary.withValues(alpha: .4), blurRadius: 16, offset: const Offset(0, 8))] : null,
        ),
        child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
          Text(today ? 'TODAY' : DateFormat('EEE').format(date).toUpperCase(), style: QE.mono(size: 10, color: fg.withValues(alpha: .8), spacing: 1)),
          const SizedBox(height: 2),
          Text('${date.day}', style: TextStyle(fontFamily: QE.display, fontSize: 26, color: fg)),
          Text(DateFormat('MMM').format(date).toUpperCase(), style: QE.mono(size: 10, color: fg.withValues(alpha: .8))),
        ]),
      ),
    );
  }
}

class _SlotChip extends StatelessWidget {
  final Slot slot;
  final bool selected;
  final VoidCallback? onTap;
  const _SlotChip({required this.slot, required this.selected, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final taken = !slot.available;
    final width = (MediaQuery.of(context).size.width - 44 - 30) / 4; // four per row
    return AnimatedScale(
      scale: selected ? 1.06 : 1,
      duration: const Duration(milliseconds: 180),
      curve: Curves.easeOutBack,
      child: PressScale(
        selected: selected,
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          width: width,
          height: 52,
          decoration: BoxDecoration(
            color: selected ? cs.primary : taken ? cs.surfaceContainerHigh.withValues(alpha: .5) : cs.surfaceContainerLow,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: selected ? cs.primary : taken ? Colors.transparent : QE.mint.withValues(alpha: .7), width: 1.5),
          ),
          child: Center(
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              if (selected) const Padding(padding: EdgeInsets.only(right: 3), child: Icon(Icons.check_rounded, size: 15, color: Colors.white)),
              if (taken) Padding(padding: const EdgeInsets.only(right: 3), child: Icon(Icons.lock_outline, size: 12, color: cs.outline)),
              Text(
                DateFormat('h:mm').format(slot.start),
                style: QE.mono(size: 13.5, color: selected ? Colors.white : taken ? cs.outline : cs.onSurface).copyWith(decoration: taken ? TextDecoration.lineThrough : null),
              ),
            ]),
          ),
        ),
      ),
    );
  }
}

class _Legend extends StatelessWidget {
  final Color color;
  final String label;
  const _Legend({required this.color, required this.label});
  @override
  Widget build(BuildContext context) => Row(children: [
        Container(width: 9, height: 9, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
        const SizedBox(width: 5),
        Text(label, style: TextStyle(fontSize: 12, color: Theme.of(context).colorScheme.onSurfaceVariant, fontWeight: FontWeight.w600)),
      ]);
}

class _SlotSkeleton extends StatefulWidget {
  const _SlotSkeleton();
  @override
  State<_SlotSkeleton> createState() => _SlotSkeletonState();
}

class _SlotSkeletonState extends State<_SlotSkeleton> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 900))..repeat(reverse: true);
  @override
  void dispose() { _c.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) {
    final w = (MediaQuery.of(context).size.width - 44 - 30) / 4;
    final c = Theme.of(context).colorScheme.surfaceContainerHighest;
    return FadeTransition(
      opacity: Tween(begin: .35, end: 1.0).animate(_c),
      child: Wrap(spacing: 10, runSpacing: 10, children: [for (var i = 0; i < 12; i++) Container(width: w, height: 52, decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(16)))]),
    );
  }
}

class _QueueStat extends StatelessWidget {
  final String label, value;
  const _QueueStat({required this.label, required this.value});
  @override
  Widget build(BuildContext context) => Column(children: [
        Text(label, style: QE.mono(size: 9.5, color: Colors.white54, spacing: 1.4)),
        const SizedBox(height: 3),
        Text(value, style: const TextStyle(fontFamily: QE.display, fontSize: 19, color: Colors.white)),
      ]);
}

/// Sticky summary shown after picking a slot: when, how long, how much, and the Continue button.
class _BookBar extends StatelessWidget {
  final Slot slot;
  final Venue venue;
  final VoidCallback onContinue;
  const _BookBar({required this.slot, required this.venue, required this.onContinue});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Container(
      padding: EdgeInsets.fromLTRB(22, 14, 22, 14 + MediaQuery.of(context).padding.bottom),
      decoration: BoxDecoration(color: cs.surfaceContainerLow, border: Border(top: BorderSide(color: cs.outlineVariant)), boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: .12), blurRadius: 20, offset: const Offset(0, -6))]),
      child: Row(children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
            Text(fmtDay(slot.start).toUpperCase(), style: QE.mono(size: 11, color: cs.onSurfaceVariant, spacing: 1.2)),
            Text('${fmtTime(slot.start)}  ·  ₹${venue.fee}', style: const TextStyle(fontFamily: QE.display, fontSize: 18)),
          ]),
        ),
        SizedBox(width: 170, child: FilledButton(onPressed: onContinue, child: const Text('CONTINUE'))),
      ]),
    );
  }
}
