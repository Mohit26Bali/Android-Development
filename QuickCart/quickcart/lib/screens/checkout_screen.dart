import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../viewmodels/cart_viewmodel.dart';
import '../viewmodels/product_viewmodel.dart';

class CheckoutScreen extends StatelessWidget {
  const CheckoutScreen({super.key});

  String formatPrice(double price) {
    return '₹${price.toStringAsFixed(2)}';
  }

  @override
  Widget build(BuildContext context) {
    final cartViewModel = context.watch<CartViewModel>();

    final cartItems = cartViewModel.cartItems;
    final totalAmount = cartViewModel.grandTotal;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Checkout'),
        backgroundColor: Colors.teal,
        foregroundColor: Colors.white,
      ),

      body: cartItems.isEmpty
          ? const Center(child: Text('Your cart is empty'))
          : SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Order summary heading
                  const Text(
                    'Order Summary',
                    style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
                  ),

                  const SizedBox(height: 16),

                  // Product list
                  ...cartItems.map((item) {
                    return Card(
                      margin: const EdgeInsets.only(bottom: 12),
                      child: Padding(
                        padding: const EdgeInsets.all(12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              item.productName,
                              style: const TextStyle(
                                fontSize: 17,
                                fontWeight: FontWeight.bold,
                              ),
                            ),

                            const SizedBox(height: 8),

                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  'Unit Price: ${formatPrice(item.unitPrice)}',
                                ),
                                Text('Quantity: ${item.quantity}'),
                              ],
                            ),

                            const SizedBox(height: 8),

                            Align(
                              alignment: Alignment.centerRight,
                              child: Text(
                                'Subtotal: ${formatPrice(item.subtotal)}',
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                  color: Colors.teal,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  }),

                  const SizedBox(height: 20),

                  // Price summary
                  Card(
                    color: Colors.teal.shade50,
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              const Text('Total Items'),
                              Text('${cartViewModel.totalQuantity}'),
                            ],
                          ),

                          const Divider(height: 24),

                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              const Text(
                                'Grand Total',
                                style: TextStyle(
                                  fontSize: 18,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              Text(
                                formatPrice(totalAmount),
                                style: const TextStyle(
                                  fontSize: 20,
                                  fontWeight: FontWeight.bold,
                                  color: Colors.teal,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: 24),

                  // Place order button
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      onPressed: cartViewModel.isLoading
                          ? null
                          : () async {
                              final response = await context
                                  .read<CartViewModel>()
                                  .placeOrder();
                              if (!context.mounted || response == null) return;

                              // Stock changed, so fetch the products again
                              context.read<ProductViewModel>().loadProducts();

                              await showDialog<void>(
                                context: context,
                                builder: (dialogContext) => AlertDialog(
                                  title: const Text('Order placed'),
                                  content: Text(
                                    '${response.message}\n'
                                    'Order #${response.order.orderId}\n'
                                    'Total: ${formatPrice(response.order.totalAmount)}',
                                  ),
                                  actions: [
                                    TextButton(
                                      onPressed: () =>
                                          Navigator.of(dialogContext).pop(),
                                      child: const Text('Continue shopping'),
                                    ),
                                  ],
                                ),
                              );

                              if (context.mounted) {
                                Navigator.of(context).pop();
                              }
                            },
                      icon: const Icon(Icons.shopping_bag),
                      label: cartViewModel.isLoading
                          ? const SizedBox(
                              height: 20,
                              width: 20,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: Colors.white,
                              ),
                            )
                          : const Text('PLACE ORDER'),
                      style: FilledButton.styleFrom(
                        backgroundColor: Colors.teal,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.all(16),
                      ),
                    ),
                  ),
                  if (cartViewModel.errorMessage != null) ...[
                    const SizedBox(height: 12),
                    Text(
                      cartViewModel.errorMessage!,
                      style: const TextStyle(color: Colors.red),
                    ),
                  ],
                ],
              ),
            ),
    );
  }
}
