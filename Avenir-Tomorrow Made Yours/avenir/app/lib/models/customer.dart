/// A customer, as listed for the admin.
class Customer {
  final int customerId;
  final String name;
  final String email;

  const Customer({
    required this.customerId,
    required this.name,
    required this.email,
  });

  factory Customer.fromJson(Map<String, dynamic> json) {
    return Customer(
      customerId: json['customerId'] as int,
      name: json['name'] as String,
      email: json['email'] as String,
    );
  }
}
