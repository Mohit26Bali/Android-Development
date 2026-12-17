import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/group.dart';
import '../services/group_service.dart';

// The group list: which groups you are in, creating, joining and opening one
class GroupsViewModel extends ChangeNotifier {
  final GroupService _service;

  GroupsViewModel(this._service);

  List<Group> groups = [];
  bool loading = false;
  bool working = false; // creating or joining
  String? error;

  // The group that is open, if any
  Group? get selected => _service.selected;

  Future<void> load() async {
    loading = true;
    error = null;
    notifyListeners();

    try {
      groups = await _service.myGroups();

      // right after login, a single group opens by itself
      if (_service.autoOpenSingle && groups.length == 1) {
        _service.select(groups.first);
      }
    } on ApiException catch (e) {
      error = e.message;
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  void open(Group group) {
    _service.select(group);
    notifyListeners(); // the app switches to the group
  }

  // Back to the list
  void switchGroup() {
    _service.leave();
    notifyListeners();
  }

  // Returns null if it worked, otherwise the message to show
  Future<String?> create(String name) =>
      _change(() => _service.create(name));

  Future<String?> join(String code) => _change(() => _service.join(code));

  Future<String?> _change(Future<Group> Function() action) async {
    working = true;
    notifyListeners();

    try {
      open(await action()); // you land in the new group
      return null;
    } on ApiException catch (e) {
      return e.message;
    } finally {
      working = false;
      notifyListeners();
    }
  }
}
