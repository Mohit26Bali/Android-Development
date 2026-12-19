import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/profile.dart';
import '../services/profile_service.dart';

/// The profile screen's state.
class ProfileViewModel extends ChangeNotifier {
  final ProfileService _service = ProfileService();

  Profile? profile;
  bool isLoading = false;
  bool isSaving = false;
  String? error;

  Future<void> load() async {
    isLoading = true;
    error = null;
    notifyListeners();

    try {
      profile = await _service.getProfile();
    } on ApiException catch (e) {
      error = e.message;
    }

    isLoading = false;
    notifyListeners();
  }

  /// Returns null on success, otherwise the message to show.
  Future<String?> update(String name, String phone) async {
    isSaving = true;
    notifyListeners();

    String? failure;
    try {
      await _service.updateProfile(name, phone);
      profile = await _service.getProfile();
    } on ApiException catch (e) {
      failure = e.message;
    }

    isSaving = false;
    notifyListeners();
    return failure;
  }

  /// Returns null on success, otherwise the message to show.
  Future<String?> changePassword(String current, String next) async {
    isSaving = true;
    notifyListeners();

    String? failure;
    try {
      await _service.changePassword(current, next);
    } on ApiException catch (e) {
      failure = e.message;
    }

    isSaving = false;
    notifyListeners();
    return failure;
  }

  /// On logout, so the next user never sees this profile.
  void clear() {
    profile = null;
    error = null;
    notifyListeners();
  }
}
