import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/cart_viewmodel.dart';
import '../viewmodels/product_viewmodel.dart';
import '../widgets/stock_label.dart';

import 'add_product_screen.dart';
import 'admin_order_dashboard_screen.dart';
import 'cart_screen.dart';
import 'order_history_screen.dart';
import 'product_detail_screen.dart';

class ProductListScreen extends StatefulWidget {
  const ProductListScreen({super.key});

  @override
  State<ProductListScreen> createState() => _ProductListScreenState();
}

class _ProductListScreenState extends State<ProductListScreen> {
  @override
  void initState() {
    super.initState();

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      context.read<ProductViewModel>().loadProducts();
    });
  }

  IconData getProductIcon(int id) {
    switch (id) {
      case 301:
        return Icons.speaker;
      case 302:
        return Icons.headphones;
      case 303:
        return Icons.watch;
      default:
        return Icons.shopping_bag;
    }
  }

  Future<void> addProductToCart(int productId, String productName) async {
    final cartViewModel = context.read<CartViewModel>();

    await cartViewModel.addItem(productId: productId, quantity: 1);

    if (!mounted) return;

    if (cartViewModel.errorMessage != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Could not add product: ${cartViewModel.errorMessage}'),
          backgroundColor: Colors.red,
        ),
      );
      return;
    }

    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text('$productName added to cart')));
  }

  Future<void> logout() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          title: const Text('Logout'),
          content: const Text('Are you sure you want to logout?'),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.pop(dialogContext, false);
              },
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () {
                Navigator.pop(dialogContext, true);
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.red,
                foregroundColor: Colors.white,
              ),
              child: const Text('Logout'),
            ),
          ],
        );
      },
    );

    if (confirm != true || !mounted) return;

    try {
      // Forget the cart, so the next user never sees it. main.dart shows the
      // login screen by itself; navigating here would remove the screen that
      // switches back after the next login
      context.read<CartViewModel>().reset();
      await context.read<AuthViewModel>().logout();
    } catch (e) {
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Logout failed: $e'),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  void openOrderHistory() {
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => const OrderHistoryScreen()),
    );
  }

  void openAdminOrders() {
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => const AdminOrderDashboardScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    final productViewModel = context.watch<ProductViewModel>();
    final authViewModel = context.watch<AuthViewModel>();

    final isAdmin = authViewModel.isAdmin;

    return Scaffold(
      appBar: AppBar(
        title: const Text('QuickCart Products'),
        backgroundColor: Colors.teal,
        foregroundColor: Colors.white,
        actions: [
          // Role-based order management menu.
          PopupMenuButton<String>(
            tooltip: 'More options',
            icon: const Icon(Icons.more_vert),
            onSelected: (value) {
              if (value == 'admin_orders' && isAdmin) {
                openAdminOrders();
              } else if (value == 'customer_orders' && !isAdmin) {
                openOrderHistory();
              }
            },
            itemBuilder: (context) {
              if (isAdmin) {
                return [
                  const PopupMenuItem<String>(
                    value: 'admin_orders',
                    child: Row(
                      children: [
                        Icon(Icons.admin_panel_settings),
                        SizedBox(width: 12),
                        Text('Admin Orders'),
                      ],
                    ),
                  ),
                ];
              }

              return [
                const PopupMenuItem<String>(
                  value: 'customer_orders',
                  child: Row(
                    children: [
                      Icon(Icons.receipt_long),
                      SizedBox(width: 12),
                      Text('My Orders'),
                    ],
                  ),
                ),
              ];
            },
          ),

          // Shopping cart icon with live item count.
          Consumer<CartViewModel>(
            builder: (context, cartViewModel, child) {
              return IconButton(
                tooltip: 'My Cart',
                onPressed: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(builder: (_) => const CartScreen()),
                  );
                },
                icon: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    const Icon(Icons.shopping_cart),
                    if (cartViewModel.totalQuantity > 0)
                      Positioned(
                        right: -8,
                        top: -8,
                        child: CircleAvatar(
                          radius: 9,
                          backgroundColor: Colors.red,
                          child: Text(
                            '${cartViewModel.totalQuantity}',
                            style: const TextStyle(
                              fontSize: 10,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              );
            },
          ),

          // Logout icon.
          IconButton(
            tooltip: 'Logout',
            icon: const Icon(Icons.logout),
            onPressed: logout,
          ),

          const SizedBox(width: 8),
        ],
      ),

      body: Builder(
        builder: (context) {
          if (productViewModel.isLoading) {
            return const Center(child: CircularProgressIndicator());
          }

          if (productViewModel.errorMessage != null) {
            return Center(child: Text(productViewModel.errorMessage!));
          }

          final products = productViewModel.products;
          final cart = context.watch<CartViewModel>();

          if (products.isEmpty) {
            return const Center(child: Text('No products available'));
          }

          return ListView.builder(
            itemCount: products.length,
            itemBuilder: (context, index) {
              final product = products[index];
              final stock = product.stockQuantity;
              // Nothing left to add once the cart holds all the stock
              final canAdd = stock > cart.quantityOf(product.id);

              return Card(
                margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                child: ListTile(
                  leading: CircleAvatar(
                    backgroundColor: Colors.teal.shade50,
                    child: Icon(getProductIcon(product.id), color: Colors.teal),
                  ),
                  title: Text(product.name),
                  subtitle: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('₹${product.price.toStringAsFixed(2)}'),
                      StockLabel(stock),
                    ],
                  ),
                  trailing: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (!isAdmin)
                        IconButton(
                          tooltip: canAdd ? 'Add to Cart' : 'No more stock',
                          icon: const Icon(Icons.add_shopping_cart),
                          color: Colors.teal,
                          onPressed: canAdd
                              ? () => addProductToCart(product.id, product.name)
                              : null,
                        ),
                      const Icon(Icons.arrow_forward_ios, size: 16),
                    ],
                  ),
                  onTap: () async {
                    final result = await Navigator.push<bool>(
                      context,
                      MaterialPageRoute(
                        builder: (_) => ProductDetailScreen(product: product),
                      ),
                    );

                    if (!context.mounted) return;

                    if (result == true) {
                      context.read<ProductViewModel>().loadProducts();
                    }
                  },
                ),
              );
            },
          );
        },
      ),

      // ADMIN ONLY: Add Product button.
      floatingActionButton: isAdmin
          ? FloatingActionButton.extended(
              onPressed: () async {
                final result = await Navigator.push<bool>(
                  context,
                  MaterialPageRoute(builder: (_) => const AddProductScreen()),
                );

                if (!context.mounted) return;

                if (result == true) {
                  context.read<ProductViewModel>().loadProducts();
                }
              },
              icon: const Icon(Icons.add),
              label: const Text('Add Product'),
            )
          : null,
    );
  }
}
