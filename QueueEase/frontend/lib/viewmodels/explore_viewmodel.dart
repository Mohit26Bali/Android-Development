import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/venue.dart';
import '../services/venue_service.dart';

/// The Explore tab's data: every provider with its live next-slot and queue summary, plus the search text and category chip.
/// Shared with the provider page, which reads a venue by id so its queue numbers stay fresh.
class ExploreViewModel extends ChangeNotifier {
  final VenueService _service;
  ExploreViewModel(this._service);

  List<Venue> venues = [];
  List<String> categories = [];
  String query = '';
  String category = 'All';
  bool loading = true;
  ApiException? error; // non-null => full-screen error with retry when there is nothing cached

  List<Venue> get filtered => _service.filter(venues, query: query, category: category);

  Venue? byId(int id) {
    for (final v in venues) {
      if (v.id == id) return v;
    }
    return null;
  }

  void setQuery(String q) { query = q; notifyListeners(); }
  void setCategory(String c) { category = c; notifyListeners(); }

  /// [silent] refreshes without the full-screen skeleton (pull-to-refresh, timer, after a booking).
  Future<void> load({bool silent = false}) async {
    if (!silent) {
      loading = true;
      notifyListeners();
    }
    try {
      final r = await Future.wait([_service.loadVenues(), _service.loadCategories()]);
      venues = r[0] as List<Venue>;
      categories = r[1] as List<String>;
      error = null;
    } on ApiException catch (e) {
      error = e;
    }
    loading = false;
    notifyListeners();
  }

  void clear() {
    venues = [];
    categories = [];
    query = '';
    category = 'All';
    error = null;
    loading = true;
    notifyListeners();
  }
}
