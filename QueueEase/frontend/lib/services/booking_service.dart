import '../models/booking.dart';
import '../repositories/booking_repository.dart';
import '../utils/validators.dart';

/// Booking business logic: checking the booking form, creating and cancelling, and sorting bookings into the Upcoming / Past /
/// Cancelled tabs. (The rules that matter, like "one booking per slot", are enforced by the backend; this layer gives instant feedback.)
class BookingService {
  final BookingRepository _repo;
  BookingService(this._repo);

  Future<List<Booking>> load() => _repo.getAll();

  /// Field errors for the booking form (empty map = valid). Keys match the backend's field names.
  Map<String, String> check({required String name, required String mobile}) {
    final e = <String, String>{};
    if (name.trim().isEmpty) e['customerName'] = 'Name is required';
    if (!isValidMobile(mobile)) e['mobile'] = 'Enter a valid 10-digit mobile number';
    return e;
  }

  Future<Booking> create({required int venueId, required int slotId, required String name, required String mobile, String? note}) =>
      _repo.create(venueId: venueId, slotId: slotId, name: name.trim(), mobile: mobile, note: note == null || note.trim().isEmpty ? null : note.trim());

  Future<Booking> cancel(int id) => _repo.cancel(id);

  List<Booking> upcoming(List<Booking> all) => all.where((b) => b.upcoming).toList()..sort((a, b) => a.start.compareTo(b.start));
  List<Booking> past(List<Booking> all) => all.where((b) => b.past).toList()..sort((a, b) => b.start.compareTo(a.start));
  List<Booking> cancelled(List<Booking> all) => all.where((b) => b.cancelled).toList()..sort((a, b) => b.start.compareTo(a.start));

  /// The soonest upcoming appointment (the "Up next" ticket).
  Booking? next(List<Booking> all) {
    final u = upcoming(all);
    return u.isEmpty ? null : u.first;
  }
}
