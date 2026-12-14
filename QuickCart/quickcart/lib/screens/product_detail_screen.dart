import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/product.dart';
import '../utils/product_icons.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/cart_viewmodel.dart';
import '../viewmodels/product_detail_viewmodel.dart';
import '../viewmodels/product_viewmodel.dart';
import '../widgets/cart_button.dart';
import '../widgets/quantity_stepper.dart';
import '../widgets/stock_label.dart';
import 'add_product_screen.dart';

class ProductDetailScreen extends StatelessWidget {
  final Product product;

  const ProductDetailScreen({super.key, required this.product});

  @override
  Widget build(BuildContext context) {
    // The chosen quantity lives in a ViewModel scoped to this screen
    return ChangeNotifierProvider(
      create: (_) => ProductDetailViewModel(product),
      child: const _ProductDetailView(),
    );
  }
}

class _ProductDetailView extends StatelessWidget {
  const _ProductDetailView();

  Future<void> _addToCart(BuildContext context) async {
    final detail = context.read<ProductDetailViewModel>();
    final cart = context.read<CartViewModel>();
    final quantity = detail.quantity;
    final messenger = ScaffoldMessenger.of(context);

    await cart.addItem(productId: detail.product.id, quantity: quantity);

    final error = cart.errorMessage;
    messenger.hideCurrentSnackBar();
    messenger.showSnackBar(
      SnackBar(
        content: Text(
          error ?? '$quantity x ${detail.product.name} added to cart',
        ),
        duration: const Duration(seconds: 2),
      ),
    );

    if (error == null && context.mounted) detail.reset();
  }

  // This screen cannot refresh in place, so after a save it reloads the list
  // and closes
  Future<void> _editProduct(BuildContext context) async {
    final productVm = context.read<ProductViewModel>();
    final product = context.read<ProductDetailViewModel>().product;
    final navigator = Navigator.of(context);

    final result = await navigator.push(
      MaterialPageRoute(builder: (_) => AddProductScreen(product: product)),
    );

    if (result != true) return;

    productVm.loadProducts();
    if (context.mounted) navigator.pop();
  }

  // Ask first, then delete on the server, reload the list and close
  Future<void> _deleteProduct(BuildContext context) async {
    final productVm = context.read<ProductViewModel>();
    final product = context.read<ProductDetailViewModel>().product;
    final navigator = Navigator.of(context);
    final messenger = ScaffoldMessenger.of(context);

    final confirm = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Delete Product?'),
        content: Text(
          'Are you sure you want to delete "${product.name}"? '
          'This cannot be undone.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Delete', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    );

    if (confirm != true) return;

    try {
      await productVm.deleteProduct(product.id);
    } catch (e) {
      messenger.showSnackBar(
        SnackBar(content: Text('Error: $e'), backgroundColor: Colors.red),
      );
      return;
    }

    messenger.showSnackBar(SnackBar(content: Text('${product.name} deleted')));
    productVm.loadProducts();
    if (context.mounted) navigator.pop();
  }

  @override
  Widget build(BuildContext context) {
    final detail = context.watch<ProductDetailViewModel>();
    final product = detail.product;
    final auth = context.watch<AuthViewModel>();
    final inCart = context.watch<CartViewModel>().quantityOf(product.id);

    return Scaffold(
      appBar: AppBar(
        title: Text(product.name),
        backgroundColor: Colors.teal,
        foregroundColor: Colors.white,
        actions: const [CartButton()],
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Center(
            child: Hero(
              tag: 'product-icon-${product.id}',
              child: CircleAvatar(
                radius: 70,
                backgroundColor: Colors.teal.shade50,
                child: Icon(
                  getProductIcon(product.id),
                  size: 80,
                  color: Colors.teal,
                ),
              ),
            ),
          ),
          const SizedBox(height: 24),
          Chip(label: Text(product.category)),
          const SizedBox(height: 8),
          Text(
            product.name,
            style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 8),
          Text(
            '₹${product.price.toStringAsFixed(2)}',
            style: const TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.bold,
              color: Colors.teal,
            ),
          ),
          const SizedBox(height: 4),
          StockLabel(product.stockQuantity),
          if (inCart > 0) ...[
            const SizedBox(height: 4),
            Text(
              '$inCart already in your cart',
              style: const TextStyle(color: Colors.blue),
            ),
          ],
          const SizedBox(height: 16),
          const Text(
            'Description',
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 6),
          Text(product.description, style: const TextStyle(height: 1.4)),
          if (product.features.isNotEmpty) ...[
            const SizedBox(height: 16),
            const Text(
              'Features',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 6),
            for (final feature in product.features)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 3),
                child: Row(
                  children: [
                    const Icon(
                      Icons.check_circle,
                      size: 18,
                      color: Colors.teal,
                    ),
                    const SizedBox(width: 8),
                    Expanded(child: Text(feature)),
                  ],
                ),
              ),
          ],
        ],
      ),

      // Quantity picker + add to cart
      bottomNavigationBar: SafeArea(
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.teal.shade50,
            border: Border(top: BorderSide(color: Colors.teal.shade100)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (auth.isAdmin)
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => _editProduct(context),
                        icon: const Icon(Icons.edit),
                        label: const Text('Edit Product'),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => _deleteProduct(context),
                        icon: const Icon(Icons.delete),
                        label: const Text('Delete'),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: Colors.red,
                        ),
                      ),
                    ),
                  ],
                ),
              if (auth.isCustomer)
                Row(
                  children: [
                    QuantityStepper(
                      quantity: detail.quantity,
                      onIncrease: detail.canIncrease(inCart)
                          ? detail.increase
                          : null,
                      onDecrease: detail.canDecrease ? detail.decrease : null,
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: detail.quantity <= detail.available(inCart)
                            ? () => _addToCart(context)
                            : null,
                        icon: const Icon(Icons.add_shopping_cart),
                        label: Text(
                          product.stockQuantity == 0
                              ? 'Out of Stock'
                              : detail.available(inCart) <= 0
                              ? 'All in your cart'
                              : 'Add to Cart  ₹${detail.total.toStringAsFixed(2)}',
                        ),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.teal,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 16),
                        ),
                      ),
                    ),
                  ],
                ),
            ],
          ),
        ),
      ),
    );
  }
}
