import '../data/api_client.dart';
import '../models/booking.dart';

/// What the rest of the app may ask of the booking data. The real implementation talks to the API;
/// a test can supply a fake with the same methods.
abstract interface class BookingRepository {
  Future<Booking> create({required int venueId, required int slotId, required String name, required String mobile, String? note});
  Future<List<Booking>> getAll();
  Future<Booking> cancel(int id);
}


/// Booking endpoints. Only calls the API and parses JSON into models.
class ApiBookingRepository implements BookingRepository {
  final ApiClient _api;
  ApiBookingRepository(this._api);

  @override
  Future<Booking> create({required int venueId, required int slotId, required String name, required String mobile, String? note}) async =>
      Booking.fromJson(await _api.post('/bookings', {'providerId': venueId, 'slotId': slotId, 'customerName': name, 'mobile': mobile, 'note': note}));

  @override
  Future<List<Booking>> getAll() async => (await _api.get('/bookings') as List).map((e) => Booking.fromJson(e)).toList();

  @override
  Future<Booking> cancel(int id) async => Booking.fromJson(await _api.patch('/bookings/$id/cancel'));
}
