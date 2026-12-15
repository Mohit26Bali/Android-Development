import '../models/product.dart';

enum ProductStockFilter { all, inStock, lowStock, outOfStock }

enum ProductSortOrder { priceLowToHigh, priceHighToLow, alphabetical }

List<Product> filterAndSortProducts({
  required List<Product> products,
  required String searchQuery,
  required ProductStockFilter stockFilter,
  required ProductSortOrder sortOrder,
}) {
  final query = searchQuery.trim().toLowerCase();
  final filtered = products.where((product) {
    final matchesSearch = product.name.toLowerCase().contains(query);
    final matchesStock = switch (stockFilter) {
      ProductStockFilter.all => true,
      ProductStockFilter.inStock => product.stockQuantity > 10,
      ProductStockFilter.lowStock =>
        product.stockQuantity > 0 && product.stockQuantity <= 10,
      ProductStockFilter.outOfStock => product.stockQuantity == 0,
    };

    return matchesSearch && matchesStock;
  }).toList();

  filtered.sort((first, second) {
    return switch (sortOrder) {
      ProductSortOrder.priceLowToHigh => first.price.compareTo(second.price),
      ProductSortOrder.priceHighToLow => second.price.compareTo(first.price),
      ProductSortOrder.alphabetical => first.name.toLowerCase().compareTo(
        second.name.toLowerCase(),
      ),
    };
  });

  return filtered;
}
