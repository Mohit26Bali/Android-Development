import 'package:flutter_test/flutter_test.dart';
import 'package:quickcart/models/product.dart';
import 'package:quickcart/utils/product_filters.dart';

void main() {
  const products = [
    Product(
      id: 1,
      name: 'Wireless Mouse',
      price: 799,
      category: 'Accessories',
      description: '',
      stockQuantity: 4,
    ),
    Product(
      id: 2,
      name: 'Wireless Keyboard',
      price: 2499,
      category: 'Accessories',
      description: '',
      stockQuantity: 20,
    ),
    Product(
      id: 3,
      name: 'USB-C Hub',
      price: 1250,
      category: 'Accessories',
      description: '',
      stockQuantity: 0,
    ),
    Product(
      id: 4,
      name: 'Wireless Headphones',
      price: 1999,
      category: 'Audio',
      description: '',
      stockQuantity: 8,
    ),
  ];

  test('search, low-stock filter, and price sort combine', () {
    final result = filterAndSortProducts(
      products: products,
      searchQuery: 'WIRELESS',
      stockFilter: ProductStockFilter.lowStock,
      sortOrder: ProductSortOrder.priceHighToLow,
    );

    expect(result.map((product) => product.name), [
      'Wireless Headphones',
      'Wireless Mouse',
    ]);
  });

  test('stock filters distinguish available, low, and out-of-stock items', () {
    expect(
      filterAndSortProducts(
        products: products,
        searchQuery: '',
        stockFilter: ProductStockFilter.inStock,
        sortOrder: ProductSortOrder.alphabetical,
      ).map((product) => product.name),
      ['Wireless Keyboard'],
    );
    expect(
      filterAndSortProducts(
        products: products,
        searchQuery: '',
        stockFilter: ProductStockFilter.outOfStock,
        sortOrder: ProductSortOrder.alphabetical,
      ).map((product) => product.name),
      ['USB-C Hub'],
    );
  });

  test('alphabetical sorting is case insensitive', () {
    final result = filterAndSortProducts(
      products: products,
      searchQuery: '',
      stockFilter: ProductStockFilter.all,
      sortOrder: ProductSortOrder.alphabetical,
    );

    expect(result.map((product) => product.name), [
      'USB-C Hub',
      'Wireless Headphones',
      'Wireless Keyboard',
      'Wireless Mouse',
    ]);
  });
}
