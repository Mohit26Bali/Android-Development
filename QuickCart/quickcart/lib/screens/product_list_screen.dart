// ignore_for_file: use_build_context_synchronously

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/cart_viewmodel.dart';
import '../viewmodels/product_viewmodel.dart';
import '../utils/product_filters.dart';

import 'add_product_screen.dart';
import 'admin_order_dashboard_screen.dart';
import 'cart_screen.dart';
import 'login_screen.dart';
import 'order_history_screen.dart';
import 'product_detail_screen.dart';

class ProductListScreen extends StatefulWidget {
  const ProductListScreen({super.key});

  @override
  State<ProductListScreen> createState() => _ProductListScreenState();
}

class _ProductListScreenState extends State<ProductListScreen> {
  String _searchQuery = '';
  ProductStockFilter _stockFilter = ProductStockFilter.all;
  ProductSortOrder _sortOrder = ProductSortOrder.priceLowToHigh;
  final TextEditingController _searchController = TextEditingController();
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

  // Determine stock availability label.
  String getStockLabel(int quantity) {
    if (quantity == 0) return 'Out of Stock';
    if (quantity <= 10) return 'Low Stock ($quantity available)';
    return 'In Stock ($quantity available)';
  }

  // Determine stock availability color.
  Color getStockColor(int quantity) {
    if (quantity == 0) return Colors.red;
    if (quantity <= 10) return Colors.orange;
    return Colors.green;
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
      await context.read<AuthViewModel>().logout();

      if (!mounted) return;

      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(builder: (_) => const LoginScreen()),
        (route) => false,
      );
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
  void dispose() {
    _searchController.dispose();
    super.dispose();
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

          final allProducts = productViewModel.products;

          if (allProducts.isEmpty) {
            return const Center(child: Text('No products available'));
          }

          final filteredProducts = filterAndSortProducts(
            products: allProducts,
            searchQuery: _searchQuery,
            stockFilter: _stockFilter,
            sortOrder: _sortOrder,
          );

          return Column(
            children: [
              // Product search field
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
                child: TextField(
                  controller: _searchController,
                  decoration: InputDecoration(
                    hintText: 'Search products by name...',
                    prefixIcon: const Icon(Icons.search),
                    suffixIcon: _searchQuery.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.clear),
                            onPressed: () {
                              _searchController.clear();

                              setState(() {
                                _searchQuery = '';
                              });
                            },
                          )
                        : null,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  onChanged: (value) {
                    setState(() {
                      _searchQuery = value;
                    });
                  },
                ),
              ),

              SizedBox(
                height: 48,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  children: [
                    for (final filter in ProductStockFilter.values)
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 4),
                        child: FilterChip(
                          label: Text(switch (filter) {
                            ProductStockFilter.all => 'All',
                            ProductStockFilter.inStock => 'In Stock',
                            ProductStockFilter.lowStock => 'Low Stock',
                            ProductStockFilter.outOfStock => 'Out of Stock',
                          }),
                          selected: _stockFilter == filter,
                          onSelected: (_) {
                            setState(() => _stockFilter = filter);
                          },
                        ),
                      ),
                  ],
                ),
              ),

              Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
                child: DropdownButtonFormField<ProductSortOrder>(
                  initialValue: _sortOrder,
                  decoration: const InputDecoration(
                    labelText: 'Sort by',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                  items: const [
                    DropdownMenuItem(
                      value: ProductSortOrder.priceLowToHigh,
                      child: Text('Price: Low to High'),
                    ),
                    DropdownMenuItem(
                      value: ProductSortOrder.priceHighToLow,
                      child: Text('Price: High to Low'),
                    ),
                    DropdownMenuItem(
                      value: ProductSortOrder.alphabetical,
                      child: Text('Name: A to Z'),
                    ),
                  ],
                  onChanged: (value) {
                    if (value != null) {
                      setState(() => _sortOrder = value);
                    }
                  },
                ),
              ),

              // Product list or no-results message
              Expanded(
                child: filteredProducts.isEmpty
                    ? const Center(child: Text('No matching products found'))
                    : ListView.builder(
                        itemCount: filteredProducts.length,
                        itemBuilder: (context, index) {
                          final product = filteredProducts[index];

                          final stockColor = getStockColor(
                            product.stockQuantity,
                          );
                          final isOutOfStock = product.stockQuantity == 0;

                          return Card(
                            margin: const EdgeInsets.symmetric(
                              horizontal: 16,
                              vertical: 8,
                            ),
                            child: ListTile(
                              leading: CircleAvatar(
                                backgroundColor: Colors.teal.shade50,
                                child: Icon(
                                  getProductIcon(product.id),
                                  color: Colors.teal,
                                ),
                              ),

                              title: Text(product.name),

                              subtitle: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text('₹${product.price.toStringAsFixed(2)}'),
                                  const SizedBox(height: 5),
                                  Text(
                                    getStockLabel(product.stockQuantity),
                                    style: TextStyle(
                                      color: stockColor,
                                      fontWeight: FontWeight.w600,
                                      fontSize: 12,
                                    ),
                                  ),
                                ],
                              ),

                              trailing: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  if (!isAdmin)
                                    IconButton(
                                      tooltip: isOutOfStock
                                          ? 'Out of Stock'
                                          : 'Add to Cart',
                                      icon: Icon(
                                        Icons.add_shopping_cart,
                                        color: isOutOfStock
                                            ? Colors.grey
                                            : Colors.teal,
                                      ),
                                      onPressed: isOutOfStock
                                          ? null
                                          : () => addProductToCart(
                                              product.id,
                                              product.name,
                                            ),
                                    ),
                                  const Icon(Icons.arrow_forward_ios, size: 16),
                                ],
                              ),

                              onTap: () {
                                Navigator.push<void>(
                                  context,
                                  MaterialPageRoute(
                                    builder: (_) =>
                                        ProductDetailScreen(product: product),
                                  ),
                                );
                              },
                            ),
                          );
                        },
                      ),
              ),
            ],
          );
        },
      ),

      floatingActionButton: isAdmin
          ? FloatingActionButton.extended(
              onPressed: () async {
                final result = await Navigator.push<bool>(
                  context,
                  MaterialPageRoute(builder: (_) => const AddProductScreen()),
                );

                if (!mounted) return;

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
