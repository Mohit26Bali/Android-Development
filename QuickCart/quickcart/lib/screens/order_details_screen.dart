import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../viewmodels/order_viewmodel.dart';

class OrderDetailsScreen extends StatefulWidget {
  final int orderId;

  const OrderDetailsScreen({
    super.key,
    required this.orderId,
  });

  @override
  State<OrderDetailsScreen> createState() =>
      _OrderDetailsScreenState();
}

class _OrderDetailsScreenState extends State<OrderDetailsScreen> {
  @override
  void initState() {
    super.initState();

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;

      context.read<OrderViewModel>().loadOrderDetails(
            widget.orderId,
          );
    });
  }

  String formatPrice(double price) {
    return '₹${price.toStringAsFixed(2)}';
  }

  String getStatus(OrderViewModel viewModel) {
    return viewModel.selectedOrder!.status.toString().split('.').last;
  }

  Color statusColor(String status) {
    switch (status.toUpperCase()) {
      case 'PLACED':
        return Colors.orange;
      case 'CONFIRMED':
        return Colors.blue;
      case 'SHIPPED':
        return Colors.deepPurple;
      case 'DELIVERED':
        return Colors.green;
      case 'CANCELLED':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  Widget buildTrackingTimeline(String currentStatus) {
    const stages = [
      'PLACED',
      'CONFIRMED',
      'SHIPPED',
      'DELIVERED',
    ];

    final currentIndex = stages.indexOf(
      currentStatus.toUpperCase(),
    );

    if (currentStatus.toUpperCase() == 'CANCELLED') {
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Row(
            children: [
              const Icon(
                Icons.cancel,
                color: Colors.red,
                size: 35,
              ),
              const SizedBox(width: 14),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Order Cancelled',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                        color: Colors.red,
                      ),
                    ),
                    SizedBox(height: 5),
                    Text(
                      'This order has been cancelled.',
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      );
    }

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Order Tracking',
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 20),

            ...List.generate(stages.length, (index) {
              final completed = currentIndex >= index;
              final isCurrent = currentIndex == index;

              final stageColor = completed
                  ? Colors.teal
                  : Colors.grey.shade400;

              final stageLabel = [
                'Order Placed',
                'Order Confirmed',
                'Order Shipped',
                'Order Delivered',
              ][index];

              final stageDescription = [
                'We have received your order.',
                'Your order has been confirmed.',
                'Your order is on its way.',
                'Your order has been delivered.',
              ][index];

              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Column(
                    children: [
                      Icon(
                        completed
                            ? Icons.check_circle
                            : Icons.radio_button_unchecked,
                        color: stageColor,
                        size: 28,
                      ),
                      if (index != stages.length - 1)
                        Container(
                          width: 2,
                          height: 48,
                          color: completed
                              ? Colors.teal
                              : Colors.grey.shade300,
                        ),
                    ],
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.only(bottom: 30),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            stageLabel,
                            style: TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 16,
                              color: completed
                                  ? Colors.teal.shade800
                                  : Colors.grey,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            stageDescription,
                            style: const TextStyle(
                              color: Colors.grey,
                            ),
                          ),
                          if (isCurrent)
                            const Padding(
                              padding: EdgeInsets.only(top: 5),
                              child: Text(
                                'Current status',
                                style: TextStyle(
                                  color: Colors.teal,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                ],
              );
            }),
          ],
        ),
      ),
    );
  }

  Future<void> refreshOrder() async {
    await context.read<OrderViewModel>().loadOrderDetails(
          widget.orderId,
        );
  }

  @override
  Widget build(BuildContext context) {
    final viewModel = context.watch<OrderViewModel>();

    return Scaffold(
      appBar: AppBar(
        title: Text('Order #${widget.orderId}'),
        backgroundColor: Colors.teal,
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            tooltip: 'Refresh order status',
            icon: const Icon(Icons.refresh),
            onPressed: viewModel.isDetailLoading
                ? null
                : refreshOrder,
          ),
        ],
      ),
      body: Builder(
        builder: (context) {
          if (viewModel.isDetailLoading) {
            return const Center(
              child: CircularProgressIndicator(),
            );
          }

          if (viewModel.detailErrorMessage != null) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.error_outline,
                      size: 55,
                      color: Colors.red,
                    ),
                    const SizedBox(height: 12),
                    Text(
                      viewModel.detailErrorMessage!,
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 16),
                    ElevatedButton(
                      onPressed: refreshOrder,
                      child: const Text('Retry'),
                    ),
                  ],
                ),
              ),
            );
          }

          final order = viewModel.selectedOrder;

          if (order == null) {
            return const Center(
              child: Text('Order details not available.'),
            );
          }

          final orderDate =
              order.orderDate.toLocal().toString().split('.')[0];

          final status = order.status.toString().split('.').last;

          return RefreshIndicator(
            onRefresh: refreshOrder,
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Card(
                  color: Colors.teal.shade50,
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Order #${order.orderId}',
                          style: const TextStyle(
                            fontSize: 22,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 12),
                        Text('Order Date: $orderDate'),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            const Text('Status: '),
                            Chip(
                              label: Text(
                                status,
                                style: const TextStyle(
                                  color: Colors.white,
                                ),
                              ),
                              backgroundColor: statusColor(status),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),

                const SizedBox(height: 16),

                buildTrackingTimeline(status),

                const SizedBox(height: 20),

                const Text(
                  'Ordered Products',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                  ),
                ),

                const SizedBox(height: 12),

                ...order.items.map((item) {
                  return Card(
                    margin: const EdgeInsets.only(bottom: 10),
                    child: Padding(
                      padding: const EdgeInsets.all(14),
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
                          Text(
                            'Unit Price: ${formatPrice(item.unitPrice)}',
                          ),
                          Text('Quantity: ${item.quantity}'),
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

                const SizedBox(height: 16),

                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Order Total',
                          style: TextStyle(
                            fontSize: 19,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        Text(
                          formatPrice(order.totalAmount),
                          style: const TextStyle(
                            fontSize: 21,
                            fontWeight: FontWeight.bold,
                            color: Colors.teal,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
