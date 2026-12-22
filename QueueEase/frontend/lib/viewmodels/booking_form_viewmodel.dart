import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/booking.dart';
import '../models/slot.dart';
import '../models/venue.dart';
import '../services/booking_service.dart';
import 'bookings_viewmodel.dart';
import 'explore_viewmodel.dart';

/// What the booking form tells the screen after Confirm.
class BookingOutcome {
  final Booking? booking; // success
  final bool slotTaken; // 409: someone else got the slot first
  final Map<String, String> errors; // field errors to show inline
  final String? message; // anything else (network...)
  const BookingOutcome({this.booking, this.slotTaken = false, this.errors = const {}, this.message});
}

/// The booking sheet for one slot. The screen passes the typed values to [submit]; this class checks the rules, creates the
/// booking through the service, refreshes the bookings and the venue cards, and reports a clear outcome (including the slot-conflict case).
class BookingFormViewModel extends ChangeNotifier {
  final BookingService _service;
  final BookingsViewModel _bookings;
  final ExploreViewModel _explore;
  final Venue venue;
  final Slot slot;
  BookingFormViewModel(this._service, this._bookings, this._explore, {required this.venue, required this.slot});

  bool busy = false;
  Map<String, String> errors = {};

  String? errorFor(String field) => errors[field];

  Future<BookingOutcome> submit({required String name, required String mobile, String? note}) async {
    errors = _service.check(name: name, mobile: mobile);
    if (errors.isNotEmpty) {
      notifyListeners();
      return BookingOutcome(errors: errors);
    }
    busy = true;
    notifyListeners();
    try {
      final booking = await _service.create(venueId: venue.id, slotId: slot.id, name: name, mobile: mobile, note: note);
      await Future.wait([_bookings.load(), _explore.load(silent: true)]); // "Up next" and the venue's next slot change
      busy = false;
      notifyListeners();
      return BookingOutcome(booking: booking);
    } on ApiException catch (e) {
      busy = false;
      errors = e.fieldErrors;
      notifyListeners();
      if (e.status == 409) return BookingOutcome(slotTaken: true, message: e.message);
      return BookingOutcome(errors: e.fieldErrors, message: e.fieldErrors.isEmpty ? e.message : null);
    }
  }
}
