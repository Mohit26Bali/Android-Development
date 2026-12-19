import '../models/profile.dart';
import '../repositories/auth_repository.dart';
import '../repositories/profile_repository.dart';

/// Profile rules: load, change details, change password.
class ProfileService {
  final ProfileRepository _repository = ProfileRepository();
  final AuthRepository _auth = AuthRepository();

  Future<Profile> getProfile() => _repository.getProfile();

  /// Saves the details and keeps the new token, so the new name shows at once.
  Future<void> updateProfile(String name, String phone) async {
    final token = await _repository.updateProfile(name, phone);
    await _auth.saveToken(token);
  }

  Future<void> changePassword(String current, String next) =>
      _repository.changePassword(current, next);
}
