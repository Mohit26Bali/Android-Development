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
    required String category,
    required String description,
    required int stockQuantity,
    required List<String> features,
  }) {
    return _apiService.addProduct(
      name: name,
      price: price,
      category: category,
      description: description,
      stockQuantity: stockQuantity,
      features: features,
    );
  }

  Future<void> updateProduct({
    required int id,
    required String name,
    required double price,
    required String description,
    required int stockQuantity,
    required String category,
    required List<String> features,
  }) {
    return _apiService.updateProduct(
      id: id,
      name: name,
      price: price,
      category: category,
      description: description,
      stockQuantity: stockQuantity,
      features: features,
    );
  }

  Future<void> deleteProduct(int id) {
    return _apiService.deleteProduct(id);
  }
}
