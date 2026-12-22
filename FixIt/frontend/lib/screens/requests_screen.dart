import '../widgets/press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/swipe_moves.dart';
import '../models/repair_request.dart';
import '../utils/app_theme.dart';
import '../utils/constants.dart';
import '../viewmodels/view_model_factory.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/request_list_viewmodel.dart';
import '../viewmodels/requests_viewmodel.dart';
import '../widgets/common.dart';
import 'create_request_screen.dart';
import 'request_details_screen.dart';

/// The JOBS tab (all requests in the caller's scope) and, with [urgentOnly], the URGENT tab (unresolved and either HIGH
/// priority or past their SLA). Search + status chips + priority filter are applied on the already-loaded list so they feel
/// instant (the API also supports ?status=&priority=&q= for other clients).
/// Technicians can SWIPE a card: right = start/resume work, left = resolve (or put on hold). The legal moves come from the
/// backend's allowedNextStatuses, so the app never guesses.
class RequestsScreen extends StatelessWidget {
  final bool urgentOnly;
  const RequestsScreen({super.key, this.urgentOnly = false});

  /// Each tab gets its OWN list view model, so the Jobs and Urgent tabs keep independent search and filters.
  @override
  Widget build(BuildContext context) => ChangeNotifierProvider(
        create: (c) => c.read<ViewModelFactory>().requestList(c.read<RequestsViewModel>(), urgentOnly: urgentOnly),
        child: const _RequestList(),
      );
}

class _RequestList extends StatelessWidget {
  const _RequestList();

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<RequestListViewModel>();
    final tech = context.watch<AuthViewModel>().isTechnician;
    final cs = Theme.of(context).colorScheme;
    final list = vm.shown;
    final query = vm.query;
    final priority = vm.priority;
    final status = vm.status;
    final urgentOnly = vm.urgentOnly;
    final base = vm.base;
    final hasAny = vm.hasAnyRequests;

    return Column(children: [
      const Padding(padding: EdgeInsets.fromLTRB(20, 10, 20, 0), child: HazardStripe(height: 8)),
      Padding(
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 4),
        child: Row(children: [
          Expanded(child: Text(urgentOnly ? 'URGENT' : tech ? 'ALL JOBS' : 'MY REQUESTS', style: FX.head(size: 40, color: cs.onSurface, spacing: 1))),
          PopupMenuButton<String?>(
            tooltip: 'Filter by priority',
            icon: Badge(isLabelVisible: priority != null, backgroundColor: FX.hazard, smallSize: 9, child: const Icon(Icons.filter_list_rounded, size: 28)),
            onSelected: (v) { HapticFeedback.selectionClick(); vm.setPriority(v == 'ALL' ? null : v); },
            itemBuilder: (_) => [
              for (final p in ['ALL', ...priorities.reversed])
                PopupMenuItem(value: p, child: Row(children: [if (p != 'ALL') PriorityTag(p) else const Text('ANY PRIORITY', style: TextStyle(fontWeight: FontWeight.w800)), if (priority == p || (priority == null && p == 'ALL')) ...[const Spacer(), const Icon(Icons.check, size: 18)]])),
            ],
          ),
        ]),
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 8),
        child: TextField(
          onChanged: vm.setQuery,
          decoration: InputDecoration(
            hintText: 'Search title, room, category or FX-code',
            prefixIcon: const Icon(Icons.search),
            suffixIcon: query.isEmpty ? null : IconButton(tooltip: 'Clear search', icon: const Icon(Icons.close), onPressed: () => vm.setQuery('')),
          ),
        ),
      ),
      SizedBox(
        height: 46,
        child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 20), children: [
          for (final s in <String?>[null, ...statuses])
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: _FilterChip(
                label: s == null ? 'ALL' : statusLabel(s),
                count: vm.count(s),
                color: s == null ? FX.hazard : statusColor(s),
                selected: status == s,
                onTap: () { HapticFeedback.selectionClick(); vm.setStatus(s); },
              ),
            ),
        ]),
      ),
      const SizedBox(height: 8),
      Expanded(
        child: RefreshIndicator(
          color: FX.graphite,
          backgroundColor: FX.hazard,
          onRefresh: vm.refresh,
          child: list.isEmpty
              // A ListView so pull-to-refresh works on the empty state too.
              ? ListView(children: [
                  SizedBox(
                    height: 380,
                    child: EmptyView(
                      icon: urgentOnly ? Icons.verified_outlined : !hasAny ? Icons.home_repair_service_outlined : Icons.search_off,
                      title: urgentOnly && base.isEmpty ? 'Nothing urgent' : !hasAny ? 'No requests yet' : 'No matches',
                      subtitle: urgentOnly && base.isEmpty ? 'No high-priority or overdue jobs right now.' : !hasAny ? (tech ? 'No reports have come in.' : 'Tap the + button to report a problem.') : 'Try another search or filter.',
                      action: !tech && !hasAny && !urgentOnly
                          ? FilledButton.icon(style: FilledButton.styleFrom(minimumSize: const Size(220, 54)), onPressed: () => Navigator.push(context, MaterialPageRoute(fullscreenDialog: true, builder: (_) => const CreateRequestScreen())), icon: const Icon(Icons.add), label: const Text('REPORT A PROBLEM'))
                          : null,
                    ),
                  ),
                ])
              : ListView.separated(
                  padding: const EdgeInsets.fromLTRB(20, 4, 20, 130),
                  itemCount: list.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 12),
                  itemBuilder: (context, i) {
                    final r = list[i];
                    final card = WorkOrderCard(r: r, showResident: tech, onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => RequestDetailsScreen(requestId: r.id))));
                    return FadeSlideIn(index: i, child: tech ? _Swipeable(request: r, moves: vm.swipeMoves(r), child: card) : card);
                  },
                ),
        ),
      ),
    ]);
  }
}

class _FilterChip extends StatelessWidget {
  final String label;
  final int count;
  final Color color;
  final bool selected;
  final VoidCallback onTap;
  const _FilterChip({required this.label, required this.count, required this.color, required this.selected, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return PressScale(
      selected: selected,
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(
          color: selected ? color : Colors.transparent,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: selected ? color : cs.outlineVariant, width: 1.8),
        ),
        child: Row(children: [
          Text(label, style: FX.head(size: 17, color: selected ? (color == FX.hazard ? FX.graphite : Colors.white) : cs.onSurface, spacing: .8)),
          const SizedBox(width: 6),
          Text('$count', style: FX.mono(size: 12, color: selected ? (color == FX.hazard ? FX.graphite : Colors.white) : cs.onSurfaceVariant)),
        ]),
      ),
    );
  }
}

/// Technician quick actions. Dismissible is used only for the swipe gesture: confirmDismiss runs the API call and then
/// returns false, so the card springs back and re-renders from the refreshed data (it never gets removed locally).
class _Swipeable extends StatelessWidget {
  final RepairRequest request;
  final SwipeMoves moves; // which statuses the swipe directions lead to (decided by the service from the backend's allowedNext)
  final Widget child;
  const _Swipeable({required this.request, required this.moves, required this.child});

  @override
  Widget build(BuildContext context) {
    final right = moves.right; // start / resume
    final left = moves.left; // resolve, or put on hold
    if (moves.none) return child; // RESOLVED: nothing to do

    DismissDirection dir = DismissDirection.horizontal;
    if (right == null) dir = DismissDirection.endToStart;
    if (left == null) dir = DismissDirection.startToEnd;

    return Dismissible(
      key: ValueKey('swipe-${request.id}-${request.status}'),
      direction: dir,
      background: _SwipeBg(alignLeft: true, status: right ?? 'IN_PROGRESS', label: request.status == 'ON_HOLD' ? 'RESUME' : 'START WORK'),
      secondaryBackground: _SwipeBg(alignLeft: false, status: left ?? 'RESOLVED', label: left == 'RESOLVED' ? 'RESOLVE' : 'PUT ON HOLD'),
      confirmDismiss: (d) async {
        final target = d == DismissDirection.startToEnd ? right : left;
        if (target == null) return false;
        HapticFeedback.mediumImpact();
        final messenger = ScaffoldMessenger.of(context);
        final error = await context.read<RequestListViewModel>().quickMove(request, target);
        messenger
          ..clearSnackBars()
          ..showSnackBar(SnackBar(content: Text(error ?? '${request.code} moved to ${statusLabel(target)}')));
        return false;
      },
      child: child,
    );
  }
}

class _SwipeBg extends StatelessWidget {
  final bool alignLeft;
  final String status, label;
  const _SwipeBg({required this.alignLeft, required this.status, required this.label});
  @override
  Widget build(BuildContext context) => Container(
        alignment: alignLeft ? Alignment.centerLeft : Alignment.centerRight,
        padding: const EdgeInsets.symmetric(horizontal: 22),
        decoration: BoxDecoration(color: statusColor(status), borderRadius: BorderRadius.circular(18)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          if (alignLeft) Icon(statusIcon(status), color: Colors.white, size: 26),
          if (alignLeft) const SizedBox(width: 8),
          Text(label, style: FX.head(size: 20, color: Colors.white, spacing: 1.2)),
          if (!alignLeft) const SizedBox(width: 8),
          if (!alignLeft) Icon(statusIcon(status), color: Colors.white, size: 26),
        ]),
      );
}
