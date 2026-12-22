import '../data/api_client.dart';
import '../models/member.dart';

/// What the rest of the app may ask of the household data. The real implementation talks to the API;
/// a test can supply a fake with the same methods.
abstract interface class HouseholdRepository {
  Future<List<Member>> members();
  Future<void> addMember({required String name, required String roleLabel, required bool adult, required String avatarEmoji, required String color, required String pin});
}


/// Household endpoints: the members with their weekly stats, and adding a new member.
class ApiHouseholdRepository implements HouseholdRepository {
  final ApiClient _api;
  ApiHouseholdRepository(this._api);

  @override
  Future<List<Member>> members() async => ((await _api.get('/household/members')) as List).map((e) => Member.fromJson(e)).toList();

  @override
  Future<void> addMember({required String name, required String roleLabel, required bool adult, required String avatarEmoji, required String color, required String pin}) =>
      _api.post('/household/members', {'name': name, 'roleLabel': roleLabel, 'adult': adult, 'avatarEmoji': avatarEmoji, 'color': color, 'pin': pin});
}
