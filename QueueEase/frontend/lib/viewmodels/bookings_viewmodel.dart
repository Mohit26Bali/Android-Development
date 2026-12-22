import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/booking.dart';
import '../services/booking_service.dart';

/// The customer's bookings, shared by Explore ("Up next"), the Tickets tab, the details page and the profile counts.
class BookingsViewModel extends ChangeNotifier {
  final BookingService _service;
  BookingsViewModel(this._service);

  List<Booking> bookings = [];
  String? error;

  List<Booking> get upcoming => _service.upcoming(bookings);
  List<Booking> get past => _service.past(bookings);
  List<Booking> get cancelled => _service.cancelled(bookings);
  Booking? get next => _service.next(bookings);

  Booking? byId(int id) {
    for (final b in bookings) {
      if (b.id == id) return b;
    }
    return null;
  }

  Future<void> load({bool silent = true}) async {
    try {
      bookings = await _service.load();
      error = null;
    } on ApiException catch (e) {
      error = e.message;
    }
    notifyListeners();
  }

  /// Cancels a booking (the backend releases the slot). Returns null when it worked, otherwise the message to show.
  Future<String?> cancel(int id) async {
    try {
      await _service.cancel(id);
      await load();
      return null;
    } on ApiException catch (e) {
      await load(); // show the true state, e.g. "already cancelled"
      return e.message;
    }
  }

  void clear() {
    bookings = [];
    error = null;
    notifyListeners();
  }
}
