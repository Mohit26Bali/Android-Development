import '../data/api_client.dart';
import '../models/slot.dart';
import '../models/venue.dart';

/// What the rest of the app may ask of the venue data. The real implementation talks to the API;
/// a test can supply a fake with the same methods.
abstract interface class VenueRepository {
  Future<List<Venue>> getVenues();
  Future<List<String>> getCategories();
  Future<List<Slot>> getSlots(int venueId, DateTime date);
}


/// Provider endpoints: the list, the categories and a provider's slots for one day.
class ApiVenueRepository implements VenueRepository {
  final ApiClient _api;
  ApiVenueRepository(this._api);

  @override
  Future<List<Venue>> getVenues() async => (await _api.get('/providers') as List).map((e) => Venue.fromJson(e)).toList();

  @override
  Future<List<String>> getCategories() async => ((await _api.get('/categories')) as List).cast<String>();

  @override
  Future<List<Slot>> getSlots(int venueId, DateTime date) async =>
      (await _api.get('/providers/$venueId/slots?date=${date.toIso8601String().substring(0, 10)}') as List).map((e) => Slot.fromJson(e)).toList();
}
