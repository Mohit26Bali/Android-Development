import '../data/api_client.dart';
import '../models/group.dart';

// The member's groups: list, create and join
class GroupRepository {
  final ApiClient _api;

  GroupRepository(this._api);

  Future<List<Group>> getMyGroups() async {
    final json = await _api.get('/groups');

    return (json as List)
        .map((item) => Group.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  Future<Group> createGroup(String name) async {
    final json = await _api.post('/groups', {'name': name});
    return Group.fromJson(json as Map<String, dynamic>);
  }

  Future<Group> joinGroup(String code) async {
    final json = await _api.post('/groups/join', {'code': code});
    return Group.fromJson(json as Map<String, dynamic>);
  }
}
