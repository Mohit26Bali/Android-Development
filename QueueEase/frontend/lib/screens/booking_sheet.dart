import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/slot.dart';
import '../models/venue.dart';
import '../utils/app_theme.dart';
import '../utils/format.dart';
import '../viewmodels/view_model_factory.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/booking_form_viewmodel.dart';
import '../viewmodels/bookings_viewmodel.dart';
import '../viewmodels/explore_viewmodel.dart';

/// Returned by the sheet when the chosen slot was grabbed by someone else while the form was open.
enum SheetResult { slotTaken }

/// Opens the booking form. Resolves to a [Booking] on success, [SheetResult.slotTaken] on a 409, or null if dismissed.
Future<Object?> showBookingSheet(BuildContext context, {required Venue venue, required Slot slot}) {
  return showModalBottomSheet<Object>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    // Each sheet gets its own short-lived view model for this venue and slot.
    builder: (_) => ChangeNotifierProvider(
      create: (_) => context.read<ViewModelFactory>().bookingForm(context.read<BookingsViewModel>(), context.read<ExploreViewModel>(), venue: venue, slot: slot),
      child: const _BookingForm(),
    ),
  );
}

class _BookingForm extends StatefulWidget {
  const _BookingForm();
  @override
  State<_BookingForm> createState() => _BookingFormState();
}

class _BookingFormState extends State<_BookingForm> {
  // Typed text is UI state; the view model receives the values on confirm. Name and mobile start as the signed-in customer's.
  late final _name = TextEditingController(text: context.read<AuthViewModel>().user?.name ?? '');
  late final _mobile = TextEditingController(text: context.read<AuthViewModel>().user?.mobile ?? '');
  final _note = TextEditingController();

  @override
  void dispose() {
    _name.dispose();
    _mobile.dispose();
    _note.dispose();
    super.dispose();
  }

  Future<void> _confirm() async {
    final vm = context.read<BookingFormViewModel>();
    final nav = Navigator.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final outcome = await vm.submit(name: _name.text, mobile: _mobile.text, note: _note.text);
    if (!mounted) return;
    if (outcome.booking != null) {
      HapticFeedback.heavyImpact();
      nav.pop(outcome.booking);
    } else if (outcome.slotTaken) {
      // The slot-conflict state: tell the user clearly, then hand control back so the grid refreshes.
      HapticFeedback.vibrate();
      await showDialog<void>(
        context: context,
        builder: (ctx) => AlertDialog(
          icon: const Icon(Icons.hourglass_disabled, color: QE.coral, size: 36),
          title: const Text('Just missed it!'),
          content: Text('${outcome.message}\n\nSomeone else booked ${fmtTime(vm.slot.start)} a moment ago. Pick another time.'),
          actions: [FilledButton(style: FilledButton.styleFrom(minimumSize: const Size(160, 48)), onPressed: () => Navigator.pop(ctx), child: const Text('PICK ANOTHER'))],
        ),
      );
      if (mounted) nav.pop(SheetResult.slotTaken);
    } else {
      HapticFeedback.heavyImpact();
      if (outcome.message != null) messenger.showSnackBar(SnackBar(content: Text(outcome.message!)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<BookingFormViewModel>();
    final cs = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final v = vm.venue;
    final s = vm.slot;
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom), // lifts the sheet above the keyboard
      child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(22, 0, 22, 24), children: [
        Text('Confirm booking', style: tt.headlineSmall),
        const SizedBox(height: 14),
        // Summary strip.
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(color: cs.primaryContainer.withValues(alpha: .6), borderRadius: BorderRadius.circular(20)),
          child: Row(children: [
            ClipRRect(borderRadius: BorderRadius.circular(14), child: Image.asset(v.photo, width: 56, height: 56, fit: BoxFit.cover, cacheWidth: 200)),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(v.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                const SizedBox(height: 2),
                Text('${fmtWhen(s.start)} – ${fmtTime(s.end)}', style: QE.mono(size: 12)),
              ]),
            ),
            Text('₹${v.fee}', style: const TextStyle(fontFamily: QE.display, fontSize: 20)),
          ]),
        ),
        const SizedBox(height: 16),
        TextField(
          controller: _name,
          textCapitalization: TextCapitalization.words,
          textInputAction: TextInputAction.next,
          decoration: InputDecoration(labelText: 'Name on the booking', prefixIcon: const Icon(Icons.person_outline), errorText: vm.errorFor('customerName')),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: _mobile,
          keyboardType: TextInputType.phone,
          maxLength: 10,
          inputFormatters: [FilteringTextInputFormatter.digitsOnly],
          decoration: InputDecoration(
              labelText: 'Mobile number', prefixText: '+91  ', prefixIcon: const Icon(Icons.phone_iphone), counterText: '',
              helperText: 'Booking for someone else? Change the name and number.', errorText: vm.errorFor('mobile')),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: _note,
          maxLength: 300,
          maxLines: 3,
          minLines: 2,
          textCapitalization: TextCapitalization.sentences,
          decoration: InputDecoration(
              labelText: 'Note for the provider (optional)', alignLabelWithHint: true,
              prefixIcon: const Padding(padding: EdgeInsets.only(bottom: 36), child: Icon(Icons.notes)), errorText: vm.errorFor('note')),
        ),
        const SizedBox(height: 6),
        Row(children: [
          Icon(Icons.info_outline, size: 16, color: cs.onSurfaceVariant),
          const SizedBox(width: 8),
          Expanded(child: Text('Pay at the venue. QueueEase does not take any payment. You can cancel free until the appointment starts.', style: TextStyle(color: cs.onSurfaceVariant, fontSize: 12.5, height: 1.35))),
        ]),
        const SizedBox(height: 18),
        FilledButton(
          onPressed: vm.busy ? null : _confirm,
          child: vm.busy ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white)) : const Text('CONFIRM BOOKING'),
        ),
      ]),
    );
  }
}
