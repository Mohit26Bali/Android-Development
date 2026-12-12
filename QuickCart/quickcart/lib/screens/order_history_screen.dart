import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../viewmodels/order_viewmodel.dart';
import 'order_details_screen.dart';

class OrderHistoryScreen extends StatefulWidget {
  const OrderHistoryScreen({super.key});

  @override
  State<OrderHistoryScreen> createState() => _OrderHistoryScreenState();
}

class _OrderHistoryScreenState extends State<OrderHistoryScreen> {
  @override
  void initState() {
    super.initState();

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      context.read<OrderViewModel>().loadOrderHistory();
    });
  }

  String formatPrice(double price) {
    return '₹${price.toStringAsFixed(2)}';
  }

  Color statusColor(String status) {
    switch (status.toUpperCase()) {
      case 'DELIVERED':
        return Colors.green;
      case 'CANCELLED':
        return Colors.red;
      case 'SHIPPED':
        return Colors.blue;
      case 'CONFIRMED':
        return Colors.teal;
      default:
        return Colors.orange;
    }
  }

  @override
  Widget build(BuildContext context) {
    final viewModel = context.watch<OrderViewModel>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('My Orders'),
        backgroundColor: Colors.teal,
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            tooltip: 'Refresh orders',
            onPressed: viewModel.isHistoryLoading
                ? null
                : viewModel.loadOrderHistory,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),

      body: Builder(
        builder: (context) {
          // Initial loading
          if (viewModel.isHistoryLoading && viewModel.orders.isEmpty) {
            return const Center(child: CircularProgressIndicator());
          }

          // API error
          if (viewModel.historyErrorMessage != null &&
              viewModel.orders.isEmpty) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.error_outline,
                      color: Colors.red,
                      size: 55,
                    ),
                    const SizedBox(height: 12),
                    Text(
                      viewModel.historyErrorMessage!,
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 16),
                    ElevatedButton(
                      onPressed: viewModel.loadOrderHistory,
                      child: const Text('Retry'),
                    ),
                  ],
                ),
              ),
            );
          }

          // Empty order history
          if (viewModel.orders.isEmpty) {
            return const Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.receipt_long_outlined,
                    size: 70,
                    color: Colors.grey,
                  ),
                  SizedBox(height: 16),
                  Text(
                    'No orders yet',
                    style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
                  ),
                  SizedBox(height: 8),
                  Text('Your previous orders will appear here.'),
                ],
              ),
            );
          }

          // Display order history
          return Column(
            children: [
              if (viewModel.isHistoryLoading) const LinearProgressIndicator(),

              Expanded(
                child: RefreshIndicator(
                  onRefresh: viewModel.loadOrderHistory,
                  child: ListView.builder(
                    padding: const EdgeInsets.all(12),
                    itemCount: viewModel.orders.length,

                    itemBuilder: (context, index) {
                      final order = viewModel.orders[index];

                      final orderDate = order.orderDate
                          .toLocal()
                          .toString()
                          .split('.')[0];

                      final currentStatusColor = statusColor(order.status);

                      return Card(
                        margin: const EdgeInsets.only(bottom: 12),

                        child: InkWell(
                          borderRadius: BorderRadius.circular(12),

                          // Open individual order details
                          onTap: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) =>
                                    OrderDetailsScreen(orderId: order.orderId),
                              ),
                            );
                          },

                          child: Padding(
                            padding: const EdgeInsets.all(16),

                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,

                              children: [
                                // Order ID and status
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,

                                  children: [
                                    Flexible(
                                      child: Text(
                                        'Order #${order.orderId}',
                                        style: const TextStyle(
                                          fontSize: 18,
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                    ),

                                    Chip(
                                      label: Text(order.status),
                                      backgroundColor: currentStatusColor
                                          .withValues(alpha: 0.12),
                                      labelStyle: TextStyle(
                                        color: currentStatusColor,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ],
                                ),

                                const SizedBox(height: 8),

                                // Order date
                                Row(
                                  children: [
                                    const Icon(
                                      Icons.calendar_today,
                                      size: 16,
                                      color: Colors.grey,
                                    ),
                                    const SizedBox(width: 8),
                                    Text('Date: $orderDate'),
                                  ],
                                ),

                                const SizedBox(height: 8),

                                // Product count
                                Row(
                                  children: [
                                    const Icon(
                                      Icons.shopping_bag_outlined,
                                      size: 16,
                                      color: Colors.grey,
                                    ),
                                    const SizedBox(width: 8),
                                    Text('Products: ${order.items.length}'),
                                  ],
                                ),

                                const Divider(height: 24),

                                // Total amount
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,

                                  children: [
                                    const Text(
                                      'Order Total',
                                      style: TextStyle(
                                        fontSize: 16,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),

                                    Text(
                                      formatPrice(order.totalAmount),
                                      style: const TextStyle(
                                        fontSize: 18,
                                        fontWeight: FontWeight.bold,
                                        color: Colors.teal,
                                      ),
                                    ),
                                  ],
                                ),

                                const SizedBox(height: 8),

                                // View details hint
                                const Align(
                                  alignment: Alignment.centerRight,
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Text(
                                        'View Details',
                                        style: TextStyle(
                                          color: Colors.teal,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                      SizedBox(width: 4),
                                      Icon(
                                        Icons.arrow_forward_ios,
                                        size: 13,
                                        color: Colors.teal,
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
