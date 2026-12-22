import 'package:flutter/foundation.dart';
import '../models/member.dart';
import '../models/overview.dart';
import '../services/task_service.dart';
import 'auth_viewmodel.dart';
import 'household_viewmodel.dart';
import 'tasks_viewmodel.dart';

/// The Today dashboard: a read-model over the tasks of whoever is selected in the member strip. Holds no data of its own.
class TodayViewModel extends ChangeNotifier {
  final TaskService _service;
  final TasksViewModel _tasks;
  final HouseholdViewModel _household;
  final AuthViewModel _auth;

  TodayViewModel(this._service, this._tasks, this._household, this._auth) {
    _tasks.addListener(notifyListeners);
    _household.addListener(notifyListeners);
  }

  @override
  void dispose() {
    _tasks.removeListener(notifyListeners);
    _household.removeListener(notifyListeners);
    super.dispose();
  }

  TodayData get data => _service.today(_tasks.scoped, _tasks.summary);
  Overview? get summary => _tasks.summary;
  /// The member selected in the strip (null = everyone).
  Member? get viewing => _tasks.viewingId == null ? null : _household.memberById(_tasks.viewingId!);
  bool get hasTasks => _tasks.scoped.isNotEmpty;

  /// "Your day", "Everyone's day" or "Tara's day".
  String get title {
    final id = _tasks.viewingId;
    if (id == null) return "Everyone's day";
    if (id == _auth.me?.id) return 'Your day';
    return "${_household.memberById(id)?.firstName ?? 'Their'}'s day";
  }

  Future<void> refresh() => _tasks.load(silent: true);
}
