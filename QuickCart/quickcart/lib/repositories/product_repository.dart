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
    required int stockQuantity,
  }) {
    return _apiService.addProduct(
      name: name,
      price: price,
      description: description,
      category: category,
      stockQuantity: stockQuantity,
    );
  }
  Future<void> updateProduct({
    required int id,
    required String name,
    required double price,
    required String description,
    required String category,
    required List<String> features,
    required int stockQuantity,
  }) {
    return _apiService.updateProduct(
      id: id,
      name: name,
      price: price,
      description: description,
      category: category,
      features: features,
      stockQuantity: stockQuantity,
    );
  }

  Future<void> deleteProduct(int id) {
    return _apiService.deleteProduct(id);
  }
}
