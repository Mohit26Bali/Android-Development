import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/member.dart';
import '../services/household_service.dart';

/// The household's members with their weekly stats (leaderboard, member strip, assignee picker).
class HouseholdViewModel extends ChangeNotifier {
  final HouseholdService _service;
  HouseholdViewModel(this._service);

  List<Member> members = [];
  ApiException? error;

  Member? memberById(int id) {
    for (final m in members) {
      if (m.id == id) return m;
    }
    return null;
  }

  List<Member> get ranked => _service.ranked(members);
  int get maxPoints => _service.maxPoints(members);

  Future<void> load() async {
    try {
      members = await _service.members();
      error = null;
    } on ApiException catch (e) {
      error = e;
    }
    notifyListeners();
  }

  void clear() {
    members = [];
    error = null;
    notifyListeners();
  }
}
