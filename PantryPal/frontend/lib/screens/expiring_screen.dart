import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import '../models/pantry_item.dart';
import '../utils/app_theme.dart';
import '../viewmodels/expiring_viewmodel.dart';
import '../widgets/common.dart';
import 'dashboard_screen.dart';

/// Items expiring within 3/7/14 days (the backend decides, not the app). Already-expired items are listed first in their own red
/// section. The window, the loading state and the grouping live in [ExpiringViewModel]; the screen draws them.
class ExpiringScreen extends StatelessWidget {
  const ExpiringScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<ExpiringViewModel>();
    final tt = Theme.of(context).textTheme;

    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
        child: Text('Expiring soon', style: tt.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
      ),
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: SegmentedButton<int>(
          showSelectedIcon: false,
          segments: const [
            ButtonSegment(value: 3, label: Text('3 days')),
            ButtonSegment(value: 7, label: Text('7 days')),
            ButtonSegment(value: 14, label: Text('14 days')),
          ],
          selected: {vm.days},
          onSelectionChanged: (s) => vm.setDays(s.first),
        ),
      ),
      const SizedBox(height: 8),
      Expanded(child: _body(context, vm)),
    ]);
  }

  Widget _body(BuildContext context, ExpiringViewModel vm) {
    if (vm.loading) return const SkeletonList(count: 4);
    if (vm.error != null) return ErrorView(message: vm.error!.message, isNetwork: vm.error!.isNetwork, onRetry: vm.load);
    final groups = vm.groups;
    if (groups.isEmpty) return EmptyView(icon: Icons.check_circle_outline, title: 'All clear', subtitle: 'Nothing expires in the next ${vm.days} days.');
    return RefreshIndicator(
      onRefresh: () => vm.load(silent: true),
      child: ListView(padding: const EdgeInsets.fromLTRB(16, 8, 16, 40), children: [
        if (groups.expired.isNotEmpty) ...[
          _header(context, 'Already expired', Icons.warning_amber_rounded, Theme.of(context).colorScheme.error),
          for (final PantryItem i in groups.expired) Padding(padding: const EdgeInsets.only(bottom: 10), child: UseSoonTile(i)),
          const SizedBox(height: 12),
        ],
        if (groups.soon.isNotEmpty) ...[
          _header(context, 'Use within ${vm.days} days', Icons.schedule, AppTheme.warn),
          for (final PantryItem i in groups.soon) Padding(padding: const EdgeInsets.only(bottom: 10), child: UseSoonTile(i)),
        ],
      ]),
    );
  }

  Widget _header(BuildContext c, String t, IconData i, Color col) => Padding(
        padding: const EdgeInsets.only(bottom: 10, top: 8),
        child: Row(children: [
          Icon(i, color: col, size: 20),
          const SizedBox(width: 8),
          Text(t, style: Theme.of(c).textTheme.titleMedium?.copyWith(color: col, fontWeight: FontWeight.w700)),
        ]),
      );
}
