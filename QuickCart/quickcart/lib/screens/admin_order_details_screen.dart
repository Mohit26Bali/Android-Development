import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/order_response.dart';
import '../viewmodels/order_viewmodel.dart';

class AdminOrderDetailsScreen extends StatefulWidget {
  final int orderId;

  const AdminOrderDetailsScreen({super.key, required this.orderId});

  @override
  State<AdminOrderDetailsScreen> createState() =>
      _AdminOrderDetailsScreenState();
}

class _AdminOrderDetailsScreenState extends State<AdminOrderDetailsScreen> {
  String? _selectedStatus;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      context.read<OrderViewModel>().loadAdminOrderDetails(widget.orderId);
    });
  }

  List<String> _availableStatuses(String status) {
    switch (status.toUpperCase()) {
      case 'PLACED':
        return ['CONFIRMED', 'CANCELLED'];
      case 'CONFIRMED':
        return ['SHIPPED', 'CANCELLED'];
      case 'SHIPPED':
        return ['DELIVERED'];
      default:
        return [];
    }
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

  String _formatPrice(double price) => '₹${price.toStringAsFixed(2)}';

  String _formatDate(DateTime date) {
    final localDate = date.toLocal();
    final day = localDate.day.toString().padLeft(2, '0');
    final month = localDate.month.toString().padLeft(2, '0');
    return '$day/$month/${localDate.year}';
  }

  Future<void> _updateStatus(OrderViewModel viewModel) async {
    final newStatus = _selectedStatus;
    if (newStatus == null || viewModel.isStatusUpdating) return;

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Confirm status update'),
        content: Text('Change order #${widget.orderId} status to $newStatus?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Confirm'),
          ),
        ],
      ),
    );

    if (!mounted || confirmed != true) return;

    final success = await viewModel.updateAdminOrderStatus(
      orderId: widget.orderId,
      status: newStatus,
    );
    if (!mounted) return;

    if (success) {
      setState(() => _selectedStatus = null);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Order status updated successfully'),
          backgroundColor: Colors.green,
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            viewModel.adminDetailErrorMessage ??
                'Unable to update order status',
          ),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  Widget _buildOrderDetails(OrderResponse order, OrderViewModel viewModel) {
    final status = order.status.toUpperCase();
    final availableStatuses = _availableStatuses(status);
    final selectedStatus = availableStatuses.contains(_selectedStatus)
        ? _selectedStatus
        : null;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Order #${order.orderId}',
                  style: const TextStyle(
                    fontSize: 21,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 12),
                Text('Order date: ${_formatDate(order.orderDate)}'),
                const SizedBox(height: 12),
                Row(
                  children: [
                    const Text('Current status: '),
                    Chip(
                      label: Text(
                        status,
                        style: const TextStyle(color: Colors.white),
                      ),
                      backgroundColor: _statusColor(status),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 20),
        const Text(
          'Ordered products',
          style: TextStyle(fontSize: 19, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 8),
        ...order.items.map(
          (item) => Card(
            child: ListTile(
              title: Text(item.productName),
              subtitle: Text(
                '${_formatPrice(item.unitPrice)} × ${item.quantity}',
              ),
              trailing: Text(
                _formatPrice(item.subtotal),
                style: const TextStyle(fontWeight: FontWeight.bold),
              ),
            ),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Order total',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
                Text(
                  _formatPrice(order.totalAmount),
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                    color: Colors.teal,
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 24),
        const Text(
          'Update order status',
          style: TextStyle(fontSize: 19, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 12),
        if (availableStatuses.isEmpty)
          const Text(
            'This order has reached a final status. '
            'No further updates are allowed.',
          )
        else ...[
          DropdownButtonFormField<String>(
            key: ValueKey('${order.orderId}-$status'),
            initialValue: selectedStatus,
            decoration: const InputDecoration(
              labelText: 'Select new status',
              border: OutlineInputBorder(),
            ),
            items: availableStatuses
                .map(
                  (value) => DropdownMenuItem(value: value, child: Text(value)),
                )
                .toList(),
            onChanged: viewModel.isStatusUpdating
                ? null
                : (value) => setState(() => _selectedStatus = value),
          ),
          const SizedBox(height: 16),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: selectedStatus == null || viewModel.isStatusUpdating
                  ? null
                  : () => _updateStatus(viewModel),
              icon: viewModel.isStatusUpdating
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.update),
              label: const Text('Update status'),
            ),
          ),
        ],
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Order #${widget.orderId}'),
        backgroundColor: Colors.teal,
        foregroundColor: Colors.white,
      ),
      body: Consumer<OrderViewModel>(
        builder: (context, viewModel, child) {
          if (viewModel.isAdminDetailLoading) {
            return const Center(child: CircularProgressIndicator());
          }

          if (viewModel.adminDetailErrorMessage != null &&
              viewModel.selectedAdminOrder == null) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      viewModel.adminDetailErrorMessage!,
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 16),
                    ElevatedButton(
                      onPressed: () =>
                          viewModel.loadAdminOrderDetails(widget.orderId),
                      child: const Text('Retry'),
                    ),
                  ],
                ),
              ),
            );
          }

          final order = viewModel.selectedAdminOrder;
          if (order == null) {
            return const Center(child: Text('Order not found'));
          }

          return _buildOrderDetails(order, viewModel);
        },
      ),
    );
  }
}
