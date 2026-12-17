import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/balance.dart';
import '../utils/format.dart';
import '../viewmodels/dashboard_viewmodel.dart';
import '../widgets/balance_chip.dart';
import '../widgets/debts_list.dart';
import '../widgets/error_retry.dart';
import '../widgets/home_navigation.dart';
import '../widgets/member_avatar.dart';
import '../widgets/profile_button.dart';
import '../viewmodels/auth_viewmodel.dart';

class BalancesScreen extends StatelessWidget {
  const BalancesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final data = context.watch<DashboardViewModel>();
    final me = context.watch<AuthViewModel>().user?.memberId;

    return Scaffold(
      appBar: AppBar(
        leading: const HomeBackButton(),
        title: const Text('Balances'),
        actions: const [ProfileButton()],
      ),
      body: data.loading
          ? const Center(child: CircularProgressIndicator())
          : data.error != null
              ? ErrorRetry(message: data.error!, onRetry: data.load)
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    const Text('Who pays whom',
                        style: TextStyle(
                            fontSize: 18, fontWeight: FontWeight.bold)),
                    DebtsList(debts: data.debts, myId: me),
                    const SizedBox(height: 16),
                    const Text('Everyone\'s balance',
                        style: TextStyle(
                            fontSize: 18, fontWeight: FontWeight.bold)),
                    for (final balance in data.balances) _card(balance, me),
                  ],
                ),
    );
  }

  Widget _card(Balance balance, int? me) {
    return Card(
      child: ListTile(
        leading: MemberAvatar(
            memberId: balance.memberId, name: balance.memberName),
        // your own row says so
        title: Text(balance.memberId == me
            ? '${balance.memberName} (You)'
            : balance.memberName),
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
