
import 'package:material_ui/material_ui.dart';

import 'quantity_stepper.dart';

class CartItemCard extends StatelessWidget {
  final String productName;
  final double price;
  final int quantity;
  final double subtotal;
  final IconData productIcon;
  final VoidCallback onIncrease;
  final VoidCallback onDecrease;
  final VoidCallback onRemove;
  final VoidCallback? onTap;

  const CartItemCard({
    super.key,
    required this.productName,
    required this.price,
    required this.quantity,
    required this.subtotal,
    required this.productIcon,
    required this.onIncrease,
    required this.onDecrease,
    required this.onRemove,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 4,
      margin: const EdgeInsets.symmetric(
        horizontal: 16,
        vertical: 8,
      ),
      clipBehavior: Clip.antiAlias,

      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(16),

          child: Row(
            children: [

              // Product icon
              CircleAvatar(
                radius: 28,
                backgroundColor: Colors.blue.shade50,
                child: Icon(
                  productIcon,
                  color: Colors.blue,
                  size: 30,
                ),
              ),

              const SizedBox(width: 16),

              // Product details
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [

                    Text(
                      productName,
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),

                    const SizedBox(height: 6),

                    Text(
                      'Price: ₹${price.toStringAsFixed(2)}',
                    ),

                    const SizedBox(height: 6),

                    Text(
                      'Subtotal: ₹${subtotal.toStringAsFixed(2)}',
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        color: Colors.blue,
                      ),
                    ),

                    const SizedBox(height: 8),

                    // Increment / decrement
                    QuantityStepper(
                      quantity: quantity,
                      onIncrease: onIncrease,
                      onDecrease: quantity > 1 ? onDecrease : null,
                    ),
                  ],
                ),
              ),

              // Remove product
              IconButton(
                onPressed: onRemove,
                icon: const Icon(Icons.delete_outline, color: Colors.red),
                tooltip: 'Remove',
              ),
            ],
          ),
        ),
      ),
    );
  }
}
