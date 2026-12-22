import '../data/api_client.dart';
import '../models/shopping_item.dart';

/// What the rest of the app may ask of the shopping data. The real implementation talks to the API;
/// a test can supply a fake with the same methods.
abstract interface class ShoppingRepository {
  Future<List<ShoppingItem>> getItems();
  Future<void> add(String name, double quantity, String unit);
  Future<void> setPurchased(int id, bool purchased);
  Future<void> delete(int id);
}


/// Shopping-list endpoints.
class ApiShoppingRepository implements ShoppingRepository {
  final ApiClient _api;
  ApiShoppingRepository(this._api);

  @override
  Future<List<ShoppingItem>> getItems() async => (await _api.get('/shopping-list') as List).map((e) => ShoppingItem.fromJson(e)).toList();

  @override
  Future<void> add(String name, double quantity, String unit) => _api.post('/shopping-list', {'name': name, 'quantity': quantity, 'unit': unit});

  @override
  Future<void> setPurchased(int id, bool purchased) => _api.patch('/shopping-list/$id/purchased?value=$purchased');

  @override
  Future<void> delete(int id) => _api.delete('/shopping-list/$id');
}
