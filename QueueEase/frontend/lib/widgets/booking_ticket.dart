import 'press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import '../models/booking.dart';
import '../utils/app_theme.dart';
import '../utils/format.dart';
import 'ticket.dart';

/// The full-size booking ticket (confirmation + details): provider, big date and time, customer, a rubber stamp for the
/// status and, on the stub, the booking reference with a barcode drawn from it. Tap the reference to copy it.
class BookingTicket extends StatelessWidget {
  final Booking booking;
  final bool animateStamp;
  const BookingTicket({super.key, required this.booking, this.animateStamp = false});

  @override
  Widget build(BuildContext context) {
    final b = booking;
    // The stamp reflects the real state: BOOKED (mint) / COMPLETED (grey) / CANCELLED (coral).
    final (stampText, stampColor) = b.cancelled ? ('CANCELLED', QE.coral) : b.past ? ('COMPLETED', const Color(0xFF8A86A8)) : ('BOOKED', const Color(0xFF0FA882));
    final muted = QE.ink.withValues(alpha: .6);

    return TicketCard(
      stubHeight: 120,
      top: Stack(children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(22, 22, 22, 6),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              ClipRRect(borderRadius: BorderRadius.circular(16), child: Image.asset(b.photo, width: 58, height: 58, fit: BoxFit.cover, cacheWidth: 220)),
              const SizedBox(width: 14),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(b.providerName, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontFamily: QE.display, fontSize: 19, color: QE.ink, height: 1.15)),
                  const SizedBox(height: 3),
                  Text('${b.providerCategory} · ${b.providerArea}', style: TextStyle(color: muted, fontWeight: FontWeight.w600)),
                ]),
              ),
            ]),
            const SizedBox(height: 22),
            Text('WHEN', style: QE.mono(size: 10.5, color: muted, spacing: 1.6)),
            const SizedBox(height: 2),
            Text(DateFormat('EEE, d MMM yyyy').format(b.start), style: const TextStyle(fontFamily: QE.display, fontSize: 24, color: QE.ink)),
            const SizedBox(height: 2),
            Text('${fmtTime(b.start)} – ${fmtTime(b.end)}', style: QE.mono(size: 18, color: QE.violet)),
            const SizedBox(height: 18),
            Row(children: [
              Expanded(child: _Field('NAME', b.customerName)),
              Expanded(child: _Field('MOBILE', '+91 ${b.mobile}')),
            ]),
            if (b.note != null && b.note!.isNotEmpty) ...[const SizedBox(height: 12), _Field('NOTE', b.note!)],
            const SizedBox(height: 12),
            _Field('VENUE', b.providerAddress),
            const SizedBox(height: 14),
          ]),
        ),
        Positioned(top: 76, right: 14, child: Stamp(stampText, color: stampColor, animate: animateStamp)),
      ]),
      stub: Padding(
        padding: const EdgeInsets.fromLTRB(22, 4, 22, 14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          PressScale(
            onTap: () {
              Clipboard.setData(ClipboardData(text: b.reference));
              HapticFeedback.selectionClick();
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Reference copied')));
            },
            child: Row(children: [
              Text('REF', style: QE.mono(size: 10.5, color: muted, spacing: 1.6)),
              const SizedBox(width: 10),
              Text(b.reference, style: QE.mono(size: 22, color: QE.ink, spacing: 2)),
              const SizedBox(width: 8),
              Icon(Icons.copy_rounded, size: 16, color: muted),
            ]),
          ),
          const SizedBox(height: 8),
          Barcode(data: b.reference, height: 40, color: b.cancelled ? QE.ink.withValues(alpha: .25) : QE.ink),
        ]),
      ),
    );
  }
}

class _Field extends StatelessWidget {
  final String label, value;
  const _Field(this.label, this.value);
  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label, style: QE.mono(size: 10.5, color: QE.ink.withValues(alpha: .55), spacing: 1.6)),
        const SizedBox(height: 2),
        Text(value, style: const TextStyle(color: QE.ink, fontWeight: FontWeight.w700, fontSize: 14.5, height: 1.25)),
      ]);
}
