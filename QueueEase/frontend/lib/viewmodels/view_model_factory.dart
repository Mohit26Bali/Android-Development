import '../models/slot.dart';
import '../models/venue.dart';
import '../services/booking_service.dart';
import '../services/queue_service.dart';
import '../services/venue_service.dart';
import 'booking_form_viewmodel.dart';
import 'bookings_viewmodel.dart';
import 'explore_viewmodel.dart';
import 'queue_viewmodel.dart';
import 'venue_viewmodel.dart';

/// Builds the SHORT-LIVED view models that individual pages and sheets own (a details page, a form sheet...).
/// It holds the services, so screens never import or touch the service layer: they ask this factory, passing the shared
/// view models the new one depends on. The long-lived view models are built once in main.dart.
class ViewModelFactory {
  final VenueService _venues;
  final BookingService _bookings;
  final QueueService _queue;
  ViewModelFactory(this._venues, this._bookings, this._queue);

  BookingFormViewModel bookingForm(BookingsViewModel bookings, ExploreViewModel explore, {required Venue venue, required Slot slot}) =>
      BookingFormViewModel(_bookings, bookings, explore, venue: venue, slot: slot);
  VenueViewModel venue(ExploreViewModel explore, QueueViewModel queue, int venueId) => VenueViewModel(_venues, _queue, explore, queue, venueId);
}
