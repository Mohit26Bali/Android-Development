import '../data/api_client.dart';
import '../models/profile.dart';

/// Data access for the profile endpoints.
class ProfileRepository {
  final ApiClient _client = ApiClient();

  /// GET /profile
  Future<Profile> getProfile() async =>
      Profile.fromJson(await _client.get('/profile'));

  /// PUT /profile. The answer holds a fresh token, because the name is in it.
  Future<String> updateProfile(String name, String phone) async {
    final body = await _client.put('/profile', {'name': name, 'phone': phone});
    return body['token'] as String;
  }

  /// POST /profile/password
  Future<void> changePassword(String current, String next) async {
    await _client.post('/profile/password', {
      'currentPassword': current,
      'newPassword': next,
    });
  }
}
