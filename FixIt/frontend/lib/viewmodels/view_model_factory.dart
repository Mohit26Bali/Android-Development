import '../services/request_service.dart';
import 'create_request_viewmodel.dart';
import 'request_details_viewmodel.dart';
import 'request_list_viewmodel.dart';
import 'requests_viewmodel.dart';

/// Builds the SHORT-LIVED view models that individual pages and sheets own (a details page, a form sheet...).
/// It holds the services, so screens never import or touch the service layer: they ask this factory, passing the shared
/// view models the new one depends on. The long-lived view models are built once in main.dart.
class ViewModelFactory {
  final RequestService _requests;
  ViewModelFactory(this._requests);

  CreateRequestViewModel createRequest(RequestsViewModel requests) => CreateRequestViewModel(_requests, requests);
  RequestListViewModel requestList(RequestsViewModel requests, {required bool urgentOnly}) => RequestListViewModel(_requests, requests, urgentOnly: urgentOnly);
  RequestDetailsViewModel requestDetails(RequestsViewModel requests, int requestId) => RequestDetailsViewModel(_requests, requests, requestId);
}
