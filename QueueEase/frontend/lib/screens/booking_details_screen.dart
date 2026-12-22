import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/booking.dart';
import '../utils/app_theme.dart';
import '../utils/format.dart';
import '../viewmodels/bookings_viewmodel.dart';
import '../widgets/booking_ticket.dart';
import '../widgets/common.dart';

/// One booking as a full ticket, with a live countdown, "copy address" and a guarded Cancel.
/// Reads the booking LIVE from BookingsViewModel so the stamp flips to CANCELLED the moment the backend confirms.
class BookingDetailsScreen extends StatefulWidget {
  final int bookingId;
  const BookingDetailsScreen({super.key, required this.bookingId});
  @override
  State<BookingDetailsScreen> createState() => _BookingDetailsScreenState();
}

class _BookingDetailsScreenState extends State<BookingDetailsScreen> {
  Timer? _tick;
  bool _cancelling = false;

  @override
  void initState() {
    super.initState();
    // Re-render every 30 s so the countdown stays honest.
    _tick = Timer.periodic(const Duration(seconds: 30), (_) { if (mounted) setState(() {}); });
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  Future<void> _cancel(Booking b) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        icon: const Icon(Icons.event_busy, color: QE.coral, size: 34),
        title: const Text('Cancel this booking?'),
        content: Text('${b.providerName}\n${fmtWhen(b.start)}\n\nThe slot is released straight away so someone else can take it. This cannot be undone.'),
        actionsAlignment: MainAxisAlignment.spaceBetween,
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('KEEP IT')),
          FilledButton(style: FilledButton.styleFrom(backgroundColor: QE.coral, minimumSize: const Size(150, 48)), onPressed: () => Navigator.pop(ctx, true), child: const Text('CANCEL BOOKING')),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    setState(() => _cancelling = true);
    final messenger = ScaffoldMessenger.of(context);
    // On failure the view model reloads the bookings, so the screen shows the true state (e.g. "already cancelled").
    final error = await context.read<BookingsViewModel>().cancel(b.id);
    if (error == null) {
      HapticFeedback.heavyImpact();
      messenger.showSnackBar(const SnackBar(content: Text('Booking cancelled. The slot is free again.')));
    } else {
      messenger.showSnackBar(SnackBar(content: Text(error)));
    }
    if (mounted) setState(() => _cancelling = false);
  }

  @override
  Widget build(BuildContext context) {
    final b = context.watch<BookingsViewModel>().byId(widget.bookingId);
    if (b == null) return Scaffold(appBar: AppBar(), body: const EmptyView(icon: Icons.search_off, title: 'Booking not found', subtitle: 'It may have been removed.'));
    final cs = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(title: const Text('Your ticket'), backgroundColor: Colors.transparent),
      body: ListView(padding: const EdgeInsets.fromLTRB(22, 8, 22, 32), children: [
        if (b.upcoming)
          Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(color: cs.primaryContainer.withValues(alpha: .7), borderRadius: BorderRadius.circular(18)),
              child: Row(children: [
                Icon(Icons.timer_outlined, color: cs.primary),
                const SizedBox(width: 10),
                Expanded(child: Text('Starts ${fmtCountdown(b.start)}', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16))),
                Text(fmtTime(b.start), style: QE.mono(size: 14)),
              ]),
            ),
          ),
        if (b.cancelled)
          Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(color: QE.coral.withValues(alpha: .14), borderRadius: BorderRadius.circular(18)),
              child: Row(children: [
                const Icon(Icons.info_outline, color: QE.coral),
                const SizedBox(width: 10),
                Expanded(child: Text('Cancelled${b.cancelledAt == null ? '' : ' ${fmtWhen(b.cancelledAt!)}'}. This slot was released.', style: const TextStyle(fontWeight: FontWeight.w700))),
              ]),
            ),
          ),
        BookingTicket(booking: b),
        const SizedBox(height: 22),
        OutlinedButton.icon(
          onPressed: () {
            Clipboard.setData(ClipboardData(text: b.providerAddress));
            HapticFeedback.selectionClick();
            ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Address copied')));
          },
          icon: const Icon(Icons.place_outlined),
          label: const Text('COPY ADDRESS'),
        ),
        if (b.canCancel) ...[
          const SizedBox(height: 12),
          FilledButton.icon(
            style: FilledButton.styleFrom(backgroundColor: QE.coral),
            onPressed: _cancelling ? null : () => _cancel(b),
            icon: _cancelling ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white)) : const Icon(Icons.close),
            label: const Text('CANCEL BOOKING'),
          ),
        ] else if (b.upcoming)
          Padding(padding: const EdgeInsets.only(top: 14), child: Text('This appointment has started, so it can no longer be cancelled.', textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant))),
      ]),
    );
  }
}
