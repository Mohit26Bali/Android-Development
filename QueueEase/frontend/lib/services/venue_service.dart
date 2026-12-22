import '../models/slots_of_day.dart';
import '../models/venue.dart';
import '../repositories/venue_repository.dart';

/// Provider business logic: listing and filtering venues, and arranging a day's slots for the date strip and slot grid.
class VenueService {
  /// Bookings open for today plus 13 days (the backend's limit).
  static const daysAhead = 14;

  final VenueRepository _repo;
  VenueService(this._repo);

  Future<List<Venue>> loadVenues() => _repo.getVenues();
  Future<List<String>> loadCategories() => _repo.getCategories();

  /// The calendar date for a position on the date strip (0 = today).
  DateTime dayAt(int index) => DateTime.now().add(Duration(days: index));

  Future<SlotsOfDay> loadDay(int venueId, DateTime date) async => SlotsOfDay((await _repo.getSlots(venueId, date)).where((s) => !s.passed).toList());

  /// Search by name, category or area, with an optional category chip ('All' = no filter).
  List<Venue> filter(List<Venue> venues, {String query = '', String category = 'All'}) {
    final q = query.trim().toLowerCase();
    return venues.where((v) {
      if (category != 'All' && v.category != category) return false;
      return q.isEmpty || v.name.toLowerCase().contains(q) || v.category.toLowerCase().contains(q) || v.area.toLowerCase().contains(q);
    }).toList();
  }
}
