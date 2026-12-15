import 'package:flutter/foundation.dart';

import '../models/product.dart';
import '../repositories/product_repository.dart';

class ProductViewModel extends ChangeNotifier {
  final ProductRepository _repository = ProductRepository();

  List<Product> _products = [];

  bool _isLoading = false;

  String? _errorMessage;

  List<Product> get products => _products;

  bool get isLoading => _isLoading;

  String? get errorMessage => _errorMessage;

  Future<void> loadProducts() async {
    _isLoading = true;
    _errorMessage = null;

    notifyListeners();

    try {
      _products = await _repository.loadProducts();
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  // CREATE: Add a new product
  Future<void> addProduct({
    required String name,
    required double price,
    required String description,
    required int stockQuantity,
    required String category,
    required List<String> features,
  }) async {
    await _repository.addProduct(
      name: name,
      price: price,
      category: category,
      description: description,
      stockQuantity: stockQuantity,
      features: features,
    );
  }

  // UPDATE: Modify an existing product
  Future<void> updateProduct({
    required int id,
    required String name,
    required double price,
    required String description,
    required int stockQuantity,
    required String category,
    required List<String> features,
  }) async {
    await _repository.updateProduct(
      id: id,
      name: name,
      price: price,
      description: description,
      stockQuantity: stockQuantity,
      category: category,
      features: features,
    );
  }

  // DELETE: Remove a product
  Future<void> deleteProduct(int id) async {
    await _repository.deleteProduct(id);
  }
}
