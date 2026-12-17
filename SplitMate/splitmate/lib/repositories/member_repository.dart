import '../data/api_client.dart';
import '../models/member.dart';

// Loads a group's members from the backend
class MemberRepository {
  final ApiClient _api; 

  MemberRepository(this._api); 

  Future<List<Member>> getMembers(int groupId) async { 
    // This method retrieves the members of a specific group from the backend.
    final json = await _api.get('/groups/$groupId/members'); // this line calls the get method of the ApiClient class to send a GET request to the backend API endpoint for retrieving members of a specific group. The groupId is passed as a parameter to construct the URL.

    return (json as List)
        .map((item) => Member.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  // The group's name, for the dashboard
  Future<String> getGroupName(int groupId) async {
    final json = await _api.get('/groups/$groupId');

    return json['name'] as String;
  }

  // Adds someone who already has an account, by their email
  Future<Member> addMember(int groupId, String email) async {
    final json = await _api.post('/groups/$groupId/members', {'email': email});

    return Member.fromJson(json as Map<String, dynamic>);
  }
}
