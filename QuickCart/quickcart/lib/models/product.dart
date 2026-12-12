class Product {
  final int id;
  final String name;
  final double price;
  final String category;
  final String description;
  final List<String> features;

  const Product({
    required this.id,
    required this.name,
    required this.price,
    required this.category,
    required this.description,
    this.features = const [],
  });

  // Convert a JSON Map from the REST API into a Product
  factory Product.fromJson(Map<String, dynamic> json) {
    return Product(
      id: json['id'] as int,
      name: json['name'] as String,
      price: (json['price'] as num).toDouble(),
      category: json['category'] as String,
      description: json['description'] as String,
      features: (json['features'] as List<dynamic>? ?? const [])
          .map((f) => f as String)
          .toList(),
    );
  }

  // Request body for POST / PUT (the server assigns the id)
  Map<String, dynamic> toJson() {
    return {
      'name': name,
      'price': price,
      'category': category,
      'description': description,
      'features': features,
    };
  }
}
