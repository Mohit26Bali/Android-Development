import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/order_response.dart';
import '../viewmodels/order_viewmodel.dart';
import 'admin_order_details_screen.dart';

class AdminOrderDashboardScreen extends StatefulWidget {
  const AdminOrderDashboardScreen({super.key});

  @override
  State<AdminOrderDashboardScreen> createState() =>
      _AdminOrderDashboardScreenState();
}

class _AdminOrderDashboardScreenState extends State<AdminOrderDashboardScreen> {
  @override
  void initState() {
    super.initState();

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;

      context.read<OrderViewModel>().loadAllOrders();
    });
  }

  Future<void> _refreshOrders() async {
    await context.read<OrderViewModel>().loadAllOrders();
  }

  Color _statusColor(String status) {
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

  String _formatDate(DateTime date) {
    final day = date.day.toString().padLeft(2, '0');
    final month = date.month.toString().padLeft(2, '0');

    return '$day/$month/${date.year}';
  }

  Widget _buildOrderCard(OrderResponse order) {
    final status = order.status.toString().split('.').last;

    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      child: ListTile(
        contentPadding: const EdgeInsets.all(16),
        title: Text(
          'Order #${order.orderId}',
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 17),
        ),
        subtitle: Padding(
          padding: const EdgeInsets.only(top: 10),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Date: ${_formatDate(order.orderDate)}'),
              const SizedBox(height: 5),
              Text('Items: ${order.items.length}'),
              const SizedBox(height: 5),
              Text(
                'Total: ₹${order.totalAmount.toStringAsFixed(2)}',
                style: const TextStyle(fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 10),
              Chip(
                label: Text(
                  status,
                  style: const TextStyle(color: Colors.white),
                ),
                backgroundColor: _statusColor(status),
              ),
            ],
          ),
        ),
        trailing: const Icon(Icons.chevron_right),
        onTap: () {
          Navigator.push(
            context,
            MaterialPageRoute(
              builder: (_) => AdminOrderDetailsScreen(orderId: order.orderId),
            ),
          );
        },
      ),
    );
  }

  Widget _buildBody(OrderViewModel viewModel) {
    if (viewModel.isAdminOrdersLoading && viewModel.allOrders.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }

    if (viewModel.adminOrdersErrorMessage != null &&
        viewModel.allOrders.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.error_outline, size: 48, color: Colors.red),
              const SizedBox(height: 12),
              const Text(
                'Unable to load orders',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 8),
              Text(
                viewModel.adminOrdersErrorMessage!,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 16),
              ElevatedButton.icon(
                onPressed: _refreshOrders,
                icon: const Icon(Icons.refresh),
                label: const Text('Retry'),
              ),
            ],
          ),
        ),
      );
    }

    if (viewModel.allOrders.isEmpty) {
      return RefreshIndicator(
        onRefresh: _refreshOrders,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          children: const [
            SizedBox(height: 150),
            Icon(Icons.receipt_long, size: 64, color: Colors.grey),
            SizedBox(height: 16),
            Center(
              child: Text('No orders found', style: TextStyle(fontSize: 18)),
            ),
          ],
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: _refreshOrders,
      child: ListView.builder(
        physics: const AlwaysScrollableScrollPhysics(),
        itemCount: viewModel.allOrders.length,
        itemBuilder: (context, index) {
          return _buildOrderCard(viewModel.allOrders[index]);
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Admin - Order Management'),
        actions: [
          IconButton(
            tooltip: 'Refresh orders',
            icon: const Icon(Icons.refresh),
            onPressed: _refreshOrders,
          ),
        ],
      ),
      body: Consumer<OrderViewModel>(
        builder: (context, viewModel, child) {
          return _buildBody(viewModel);
        },
      ),
    );
  }
}
