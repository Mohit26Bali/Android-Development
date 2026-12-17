import 'package:material_ui/material_ui.dart';

import '../models/debt.dart';
import '../utils/app_colors.dart';
import '../utils/format.dart';
import 'member_avatar.dart';

// "Who pays whom": the fewest payments that settle the group.
// Your own payments are written as "You pay..." and "...pays you".
class DebtsList extends StatelessWidget {
  final List<Debt> debts;
  final int? myId;

  const DebtsList({super.key, required this.debts, required this.myId});

  @override
  Widget build(BuildContext context) {
    if (debts.isEmpty) {
      return const Card(
        child: ListTile(
          leading: Icon(Icons.check_circle, color: AppColors.successText),
          title: Text('Everyone is settled up'),
        ),
      );
    }

    return Card(
      child: Column(
        children: [
          for (final debt in debts) _row(context, debt),
        ],
      ),
    );
  }

  Widget _row(BuildContext context, Debt debt) {
    final iPay = debt.fromMemberId == myId;
    final iGet = debt.toMemberId == myId;

    final sentence = iPay
        ? 'You pay ${debt.toName}'
        : iGet
            ? '${debt.fromName} pays you'
            : '${debt.fromName} pays ${debt.toName}';

    // red when you have to pay, green when you receive, plain for others
    final color = iPay
        ? AppColors.errorText
        : iGet
            ? AppColors.successText
            : Theme.of(context).colorScheme.onSurfaceVariant;

    return ListTile(
      leading: MemberAvatar(memberId: debt.fromMemberId, name: debt.fromName),
      title: Text(sentence),
      trailing: Text(money(debt.amount),
          style: TextStyle(fontWeight: FontWeight.bold, color: color)),
    );
  }
}
