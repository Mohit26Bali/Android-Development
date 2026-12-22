import 'package:flutter_test/flutter_test.dart';
import 'package:fixit/models/history_item.dart';
import 'package:fixit/models/overview.dart';
import 'package:fixit/models/repair_request.dart';
import 'package:fixit/repositories/request_repository.dart';
import 'package:fixit/services/request_service.dart';
import 'package:fixit/viewmodels/requests_viewmodel.dart';

/// A fake repository: no HTTP, no backend. It proves the service and view model depend on the INTERFACE only.
class FakeRequestRepository implements RequestRepository {
  final List<RepairRequest> data;
  FakeRequestRepository(this.data);

  @override
  Future<List<RepairRequest>> getAll() async => data;

  @override
  Future<Overview> getOverview() async => const Overview(open: 2, inProgress: 0, onHold: 0, resolved: 0, total: 2, urgentOpen: 1, slaBreached: 0, resolvedThisWeek: 0);

  @override
  Future<List<HistoryItem>> getHistory(int id) async => [];

  @override
  dynamic noSuchMethod(Invocation invocation) => throw UnimplementedError('${invocation.memberName} is not needed in this test');
}

RepairRequest request(int id, String priority, {String status = 'OPEN', bool breached = false, List<String> next = const ['IN_PROGRESS']}) => RepairRequest.fromJson({
      'id': id, 'code': 'FX-$id', 'title': 'Request $id', 'description': 'd', 'category': 'Plumbing', 'location': 'Kitchen', 'priority': priority,
      'status': status, 'residentName': 'Ira', 'residentFlat': 'B-1', 'createdAt': DateTime.now().toIso8601String(),
      'updatedAt': DateTime.now().toIso8601String(), 'slaDueAt': DateTime.now().add(const Duration(days: 1)).toIso8601String(),
      'resolvedAt': null, 'preferredVisitDate': null, 'slaBreached': breached, 'allowedNextStatuses': next,
    });

void main() {
  test('view model loads through the service; the technician\'s next job ranks SLA breaches first', () async {
    final vm = RequestsViewModel(RequestService(FakeRequestRepository([request(1, 'HIGH'), request(2, 'LOW', breached: true)])));
    await vm.load();
    expect(vm.requests.length, 2);
    expect(vm.nextJob?.id, 2); // breached (rank 100) beats HIGH (rank 20)
    expect(vm.urgentBadge, 1);
  });

  test('swipe moves come from the backend allowedNext list, never guessed', () {
    final service = RequestService(FakeRequestRepository([]));
    final moves = service.swipeMoves(request(1, 'LOW', status: 'IN_PROGRESS', next: ['RESOLVED', 'ON_HOLD']));
    expect(moves.right, isNull); // already in progress: nothing to start
    expect(moves.left, 'RESOLVED');
  });
}
