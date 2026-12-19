import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/app_notification.dart';
import '../utils/format.dart';
import '../viewmodels/notification_viewmodel.dart';

/// Messages from the bank. Unread ones have a dot; tapping one reads it.
class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) context.read<NotificationViewModel>().load();
    });
  }

  (IconData, Color) _look(AppNotification n) => switch (n.type) {
    'CREDIT' => (Icons.arrow_downward, Colors.greenAccent),
    'DEBIT' => (Icons.arrow_upward, Colors.redAccent),
    'CARD' => (Icons.credit_card, Colors.lightBlueAccent),
    'SECURITY' => (Icons.shield_outlined, Colors.orangeAccent),
    _ => (Icons.info_outline, Colors.white70),
  };

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<NotificationViewModel>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          if (vm.unread > 0)
            TextButton(
              onPressed: vm.markAllRead,
              child: const Text('Mark all read'),
            ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: vm.load,
        child: ListView(
          padding: const EdgeInsets.all(12),
          children: [
            if (vm.isLoading && vm.items.isEmpty)
              const Center(child: CircularProgressIndicator())
            else if (vm.error != null) ...[
              Text(vm.error!, textAlign: TextAlign.center),
              TextButton(onPressed: vm.load, child: const Text('Retry')),
            ] else if (vm.items.isEmpty)
              const Padding(
                padding: EdgeInsets.all(32),
                child: Text(
                  'Nothing yet.\nPayments and card activity show up here.',
                  textAlign: TextAlign.center,
                ),
              ),
            for (final n in vm.items)
              Card(
                child: ListTile(
                  onTap: () => vm.markRead(n),
                  leading: CircleAvatar(
                    backgroundColor: _look(n).$2.withValues(alpha: 0.15),
                    child: Icon(_look(n).$1, color: _look(n).$2),
                  ),
                  title: Text(
                    n.title,
                    style: TextStyle(
                      fontWeight: n.isRead ? FontWeight.normal : FontWeight.bold,
                    ),
                  ),
                  subtitle: Text('${n.message}\n${formatDate(n.createdAt)}'),
                  isThreeLine: true,
                  trailing: n.isRead
                      ? null
                      : const Icon(Icons.circle, size: 10, color: Colors.amber),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
