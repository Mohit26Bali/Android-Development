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
    required int stockQuantity,
  }) {
    return _apiService.addProduct(
      name: name,
      price: price,
      description: description,
      stockQuantity: stockQuantity,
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
      description: description,
      stockQuantity: stockQuantity,
    );
  }

  Future<void> deleteProduct(int id) {
    return _apiService.deleteProduct(id);
  }
}
