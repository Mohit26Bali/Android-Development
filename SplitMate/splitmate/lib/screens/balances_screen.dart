import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/balance.dart';
import '../utils/format.dart';
import '../viewmodels/dashboard_viewmodel.dart';
import '../widgets/balance_chip.dart';
import '../widgets/error_retry.dart';
import '../widgets/member_avatar.dart';

class BalancesScreen extends StatelessWidget {
  const BalancesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final data = context.watch<DashboardViewModel>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Balances'),
      ),
      body: data.loading
          ? const Center(child: CircularProgressIndicator())
          : data.error != null
              ? ErrorRetry(message: data.error!, onRetry: data.load)
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    for (final balance in data.balances) _card(balance),
                  ],
                ),
    );
  }

  Widget _card(Balance balance) {
    return Card(
      child: ListTile(
        leading: MemberAvatar(
            memberId: balance.memberId, name: balance.memberName),
        title: Text(balance.memberName),
        // where the number comes from
        subtitle: Text([
          'Paid ${money(balance.totalPaid)} · '
              'Share ${money(balance.totalShare)}',
          if (balance.paidBack > 0)
            'Paid back ${money(balance.paidBack)}',
          if (balance.received > 0)
            'Received ${money(balance.received)}',
        ].join('\n')),
        trailing: BalanceChip(balance: balance),
      ),
    );
  }
}
