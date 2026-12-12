import '../models/product.dart';
import '../services/api_service.dart';

class ProductRepository {

  final ApiService _apiService = ApiService();

  Future<List<Product>> loadProducts() {
    return _apiService.fetchProducts();
  }

Future<void> addProduct({
    required String name,
    required double price,
    required String description,
    required String category,
  }) {
    return _apiService.addProduct(
      name: name,
      price: price,
      description: description,
      category: category,
    );
  }
  Future<void> updateProduct({
    required int id,
    required String name,
    required double price,
    required String description,
    required String category,
    required List<String> features,
  }) {
    return _apiService.updateProduct(
      id: id,
      name: name,
      price: price,
      description: description,
      category: category,
      features: features,
    );
  }

  Future<void> deleteProduct(int id) {
    return _apiService.deleteProduct(id);
  }
}
