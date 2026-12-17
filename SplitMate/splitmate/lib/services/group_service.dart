import '../models/group.dart';
import '../repositories/group_repository.dart';

// The member's groups, and which one is open right now
class GroupService {
  final GroupRepository _repository;

  GroupService(this._repository);

  Group? _selected;

  // With a single group, open it straight after login. Switching groups on
  // purpose turns this off, so the list stays on screen.
  bool autoOpenSingle = true;

  Group? get selected => _selected;

  Future<List<Group>> myGroups() => _repository.getMyGroups();

  Future<Group> create(String name) => _repository.createGroup(name.trim());

  Future<Group> join(String code) => _repository.joinGroup(code.trim());

  void select(Group group) {
    _selected = group;
  }

  // Back to the list of groups
  void leave() {
    _selected = null;
    autoOpenSingle = false;
  }

  // Logging out forgets everything
  void reset() {
    _selected = null;
    autoOpenSingle = true;
  }
}
