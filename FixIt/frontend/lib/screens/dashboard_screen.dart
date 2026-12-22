import '../widgets/press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/repair_request.dart';
import '../utils/app_theme.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/dashboard_viewmodel.dart';
import '../widgets/common.dart';
import '../widgets/pipeline.dart';
import 'create_request_screen.dart';
import 'request_details_screen.dart';

/// Home tab, role-aware: a resident sees THEIR requests; a technician sees the whole site's queue.
/// Pipeline bar of counts, three key tiles, "needs attention", and the latest requests.
class DashboardScreen extends StatelessWidget {
  final void Function(int tab) onNavigate;
  const DashboardScreen({super.key, required this.onNavigate});

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<DashboardViewModel>();
    final user = context.watch<AuthViewModel>().user!;
    final s = vm.overview!;
    final cs = Theme.of(context).colorScheme;
    final tech = user.isTechnician;

    final attention = vm.attention; // unresolved work that needs eyes first (SLA breached, then HIGH priority, then oldest)
    final latest = vm.latest;

    void open(RepairRequest r) => Navigator.push(context, MaterialPageRoute(builder: (_) => RequestDetailsScreen(requestId: r.id)));

    return RefreshIndicator(
      color: FX.graphite,
      backgroundColor: FX.hazard,
      onRefresh: vm.refresh,
      child: ListView(padding: const EdgeInsets.fromLTRB(20, 0, 20, 130), children: [
        const SizedBox(height: 10),
        const HazardStripe(height: 8),
        const SizedBox(height: 14),
        Row(children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(tech ? 'CONTROL ROOM' : 'MY HOME · ${user.flat}', style: FX.mono(size: 12, color: cs.onSurfaceVariant, spacing: 2)),
              const SizedBox(height: 2),
              Text('HEY, ${user.firstName.toUpperCase()}', style: FX.head(size: 44, color: cs.onSurface, spacing: 1)),
            ]),
          ),
          PressScale(
            onTap: () => onNavigate(3),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
              decoration: BoxDecoration(color: FX.hazard, borderRadius: BorderRadius.circular(10)),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                Icon(tech ? Icons.engineering : Icons.home_work_outlined, size: 18, color: FX.graphite),
                const SizedBox(width: 5),
                Text(tech ? 'TECH' : 'RESIDENT', style: FX.head(size: 15, color: FX.graphite, spacing: 1)),
              ]),
            ),
          ),
        ]),
        const SizedBox(height: 18),
        // Status pipeline overview.
        FadeSlideIn(
          index: 0,
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Text(tech ? 'SITE PIPELINE' : 'MY PIPELINE', style: FX.head(size: 20, color: cs.onSurface)),
                  const Spacer(),
                  Text('${s.total} TOTAL', style: FX.mono(size: 11, color: cs.onSurfaceVariant)),
                ]),
                const SizedBox(height: 14),
                PipelineBar(summary: s, onTap: (_) => onNavigate(1)),
              ]),
            ),
          ),
        ),
        const SizedBox(height: 12),
        Row(children: [
          Expanded(child: FadeSlideIn(index: 1, child: _Tile(label: 'URGENT OPEN', value: s.urgentOpen, color: FX.high, icon: Icons.priority_high, onTap: () => onNavigate(2)))),
          const SizedBox(width: 10),
          Expanded(child: FadeSlideIn(index: 2, child: _Tile(label: 'SLA BREACHED', value: s.slaBreached, color: FX.medium, icon: Icons.timer_off_outlined, onTap: () => onNavigate(2)))),
          const SizedBox(width: 10),
          Expanded(child: FadeSlideIn(index: 3, child: _Tile(label: 'DONE / 7 DAYS', value: s.resolvedThisWeek, color: FX.resolved, icon: Icons.verified_outlined, onTap: () => onNavigate(1)))),
        ]),
        if (vm.isEmpty) ...[
          const SizedBox(height: 30),
          EmptyView(
            icon: tech ? Icons.celebration_outlined : Icons.home_repair_service_outlined,
            title: tech ? 'Queue is clear' : 'Nothing reported yet',
            subtitle: tech ? 'No requests have come in.' : 'Something broken at home? Report it and track it here.',
            action: tech ? null : FilledButton.icon(
              style: FilledButton.styleFrom(minimumSize: const Size(220, 54)),
              onPressed: () => Navigator.push(context, MaterialPageRoute(fullscreenDialog: true, builder: (_) => const CreateRequestScreen())),
              icon: const Icon(Icons.add),
              label: const Text('REPORT A PROBLEM'),
            ),
          ),
        ] else ...[
          if (attention.isNotEmpty) ...[
            const SizedBox(height: 22),
            _SectionTitle(icon: Icons.warning_amber_rounded, color: FX.high, text: 'NEEDS ATTENTION', trailing: 'SEE ALL', onTrailing: () => onNavigate(2)),
            const SizedBox(height: 10),
            for (final (i, r) in attention.indexed) Padding(padding: const EdgeInsets.only(bottom: 10), child: FadeSlideIn(index: i, child: WorkOrderCard(r: r, showResident: tech, onTap: () => open(r)))),
          ],
          const SizedBox(height: 14),
          _SectionTitle(icon: Icons.history, color: cs.onSurface, text: 'LATEST', trailing: 'ALL JOBS', onTrailing: () => onNavigate(1)),
          const SizedBox(height: 10),
          for (final (i, r) in latest.indexed) Padding(padding: const EdgeInsets.only(bottom: 10), child: FadeSlideIn(index: i, child: WorkOrderCard(r: r, showResident: tech, onTap: () => open(r)))),
        ],
      ]),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String text, trailing;
  final VoidCallback onTrailing;
  const _SectionTitle({required this.icon, required this.color, required this.text, required this.trailing, required this.onTrailing});
  @override
  Widget build(BuildContext context) => Row(children: [
        Icon(icon, color: color, size: 22),
        const SizedBox(width: 6),
        Text(text, style: FX.head(size: 24, color: Theme.of(context).colorScheme.onSurface)),
        const Spacer(),
        TextButton(onPressed: () { HapticFeedback.selectionClick(); onTrailing(); }, child: Text(trailing, style: FX.mono(size: 11.5, color: Theme.of(context).colorScheme.onSurfaceVariant, spacing: 1))),
      ]);
}

class _Tile extends StatelessWidget {
  final String label;
  final int value;
  final Color color;
  final IconData icon;
  final VoidCallback onTap;
  const _Tile({required this.label, required this.value, required this.color, required this.icon, required this.onTap});
  @override
  Widget build(BuildContext context) => Material(
        color: color.withValues(alpha: .14),
        borderRadius: BorderRadius.circular(16),
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 12, 8, 12),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Icon(icon, color: color, size: 22),
              const SizedBox(height: 6),
              CountUp(value, style: FX.head(size: 40, color: color, spacing: 0)),
              Text(label, maxLines: 1, style: FX.mono(size: 9.5, color: color, spacing: .5)),
            ]),
          ),
        ),
      );
}
