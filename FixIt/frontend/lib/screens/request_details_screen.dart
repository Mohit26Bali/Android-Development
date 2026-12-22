import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/history_item.dart';
import '../models/repair_request.dart';
import '../utils/app_theme.dart';
import '../utils/constants.dart';
import '../utils/format.dart';
import '../viewmodels/view_model_factory.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/request_details_viewmodel.dart';
import '../viewmodels/requests_viewmodel.dart';
import '../widgets/common.dart';
import '../widgets/pipeline.dart';
import 'status_sheet.dart';

/// One request in full: photo header, SLA clock, the animated status pipeline, key facts, the description and the complete
/// status history. Technicians also get an UPDATE STATUS bar. The request is read LIVE from AppState, so after a status
/// change the pipeline animates to the new stage and a new line appears in the timeline.
class RequestDetailsScreen extends StatelessWidget {
  final int requestId;
  const RequestDetailsScreen({super.key, required this.requestId});

  /// The page owns a short-lived view model (the request itself comes live from the shared requests view model).
  @override
  Widget build(BuildContext context) => ChangeNotifierProvider(
        create: (c) => c.read<ViewModelFactory>().requestDetails(c.read<RequestsViewModel>(), requestId),
        child: const _DetailsBody(),
      );
}

class _DetailsBody extends StatelessWidget {
  const _DetailsBody();

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<RequestDetailsViewModel>();
    final tech = context.watch<AuthViewModel>().isTechnician;
    final r = vm.request;
    if (r == null) {
      return Scaffold(appBar: AppBar(), body: const EmptyView(icon: Icons.search_off, title: 'Request not found', subtitle: 'It may belong to someone else, or was removed.'));
    }
    final cs = Theme.of(context).colorScheme;

    return Scaffold(
      bottomNavigationBar: tech && r.allowedNext.isNotEmpty
          ? SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
                child: FilledButton.icon(
                  onPressed: () async {
                    HapticFeedback.mediumImpact();
                    await showStatusSheet(context, r);
                  },
                  icon: const Icon(Icons.swap_horiz_rounded),
                  label: const Text('UPDATE STATUS'),
                ),
              ),
            )
          : null,
      body: CustomScrollView(slivers: [
        SliverAppBar(
          expandedHeight: 230,
          pinned: true,
          backgroundColor: FX.graphite,
          foregroundColor: Colors.white,
          title: Text(r.code, style: FX.mono(size: 15, color: FX.hazard, spacing: 1.5)),
          flexibleSpace: FlexibleSpaceBar(
            collapseMode: CollapseMode.parallax,
            background: Stack(fit: StackFit.expand, children: [
              Hero(tag: 'photo-${r.id}', child: Image.asset(r.photo, fit: BoxFit.cover)),
              const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x66000000), Color(0xEE16181C)]))),
              Positioned(
                left: 20, right: 20, bottom: 24,
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                  Row(children: [PriorityTag(r.priority), const SizedBox(width: 8), Icon(categoryIcon(r.category), color: FX.hazard, size: 18), const SizedBox(width: 4), Text(r.category.toUpperCase(), style: FX.head(size: 17, color: Colors.white70))]),
                  const SizedBox(height: 6),
                  Text(r.title, maxLines: 3, overflow: TextOverflow.ellipsis, style: FX.head(size: 34, color: Colors.white, spacing: .3)),
                ]),
              ),
              const Positioned(bottom: 0, left: 0, right: 0, child: HazardStripe(height: 10)),
            ]),
          ),
        ),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 18, 20, 30),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              _SlaBanner(r),
              const SizedBox(height: 14),
              Card(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Text('PROGRESS', style: FX.head(size: 22, color: cs.onSurface)),
                      const Spacer(),
                      StatusChip(r.status, large: true),
                    ]),
                    const SizedBox(height: 12),
                    StatusPipeline(status: r.status),
                    Center(child: Text('Updated ${fmtAgo(r.updatedAt)}', style: FX.mono(size: 11, color: cs.onSurfaceVariant, weight: FontWeight.w400))),
                    const SizedBox(height: 8),
                  ]),
                ),
              ),
              const SizedBox(height: 14),
              Row(children: [
                Expanded(child: _Fact(icon: Icons.place_outlined, label: 'ROOM', value: r.location)),
                const SizedBox(width: 10),
                Expanded(child: _Fact(icon: Icons.event_outlined, label: 'VISIT', value: r.preferredVisitDate == null ? 'No preference' : fmtDate(r.preferredVisitDate!))),
              ]),
              const SizedBox(height: 10),
              Row(children: [
                Expanded(child: _Fact(icon: Icons.person_outline, label: 'REPORTED BY', value: '${r.residentName} · ${r.residentFlat}')),
                const SizedBox(width: 10),
                Expanded(child: _Fact(icon: Icons.schedule, label: 'REPORTED', value: fmtDateTime(r.createdAt))),
              ]),
              const SizedBox(height: 18),
              Text('DESCRIPTION', style: FX.head(size: 22, color: cs.onSurface)),
              const SizedBox(height: 6),
              Card(child: Padding(padding: const EdgeInsets.all(16), child: Text(r.description, style: const TextStyle(height: 1.5, fontSize: 15.5)))),
              const SizedBox(height: 22),
              Text('STATUS HISTORY', style: FX.head(size: 22, color: cs.onSurface)),
              const SizedBox(height: 10),
              if (vm.loadingHistory)
                const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator()))
              else if (vm.historyError != null)
                Text('Could not load history: ${vm.historyError}', style: const TextStyle(color: FX.high))
              else
                Column(children: [for (final (i, h) in vm.history.indexed) FadeSlideIn(index: i, child: _TimelineRow(item: h, first: i == 0, last: i == vm.history.length - 1))]),
              if (!tech && !r.resolved)
                Padding(
                  padding: const EdgeInsets.only(top: 12),
                  child: Text('A technician will update this request. Changes appear here automatically.', style: TextStyle(color: cs.onSurfaceVariant)),
                ),
              if (tech && r.resolved)
                Padding(padding: const EdgeInsets.only(top: 12), child: Text('RESOLVED is final: this request can no longer be changed.', style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w700))),
            ]),
          ),
        ),
      ]),
    );
  }
}

class _SlaBanner extends StatelessWidget {
  final RepairRequest r;
  const _SlaBanner(this.r);
  @override
  Widget build(BuildContext context) {
    final String text;
    final Color color;
    final IconData icon;
    if (r.resolved) {
      final took = r.resolvedAt?.difference(r.createdAt);
      final tookText = took == null ? '' : ' in ${took.inDays >= 1 ? '${took.inDays}d ${took.inHours % 24}h' : '${took.inHours}h ${took.inMinutes % 60}m'}';
      color = r.slaBreached ? FX.high : FX.resolved;
      icon = r.slaBreached ? Icons.timer_off_outlined : Icons.verified_outlined;
      text = 'RESOLVED$tookText  ·  ${r.slaBreached ? 'SLA MISSED' : 'SLA MET'}';
    } else if (r.slaBreached) {
      color = FX.high;
      icon = Icons.warning_amber_rounded;
      text = 'SLA BREACHED  ·  ${fmtSla(r.slaDueAt).toUpperCase()}';
    } else {
      color = FX.resolved;
      icon = Icons.timer_outlined;
      text = 'SLA  ·  ${fmtSla(r.slaDueAt).toUpperCase()}';
    }
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(color: color.withValues(alpha: .14), borderRadius: BorderRadius.circular(14), border: Border.all(color: color, width: 1.8)),
      child: Column(children: [
        if (!r.resolved && r.slaBreached) const HazardStripe(height: 7),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          child: Row(children: [Icon(icon, color: color), const SizedBox(width: 10), Expanded(child: Text(text, style: FX.head(size: 19, color: color, spacing: .8)))]),
        ),
      ]),
    );
  }
}

class _Fact extends StatelessWidget {
  final IconData icon;
  final String label, value;
  const _Fact({required this.icon, required this.label, required this.value});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: cs.surfaceContainerLow, borderRadius: BorderRadius.circular(14), border: Border.all(color: cs.outlineVariant, width: 1.5)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [Icon(icon, size: 16, color: cs.onSurfaceVariant), const SizedBox(width: 5), Text(label, style: FX.mono(size: 9.5, color: cs.onSurfaceVariant, spacing: 1))]),
        const SizedBox(height: 4),
        Text(value, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14.5, height: 1.2)),
      ]),
    );
  }
}

/// One history line on a vertical rail: a coloured node, the status, who/when and the note.
class _TimelineRow extends StatelessWidget {
  final HistoryItem item;
  final bool first, last;
  const _TimelineRow({required this.item, required this.first, required this.last});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final c = statusColor(item.newStatus);
    return IntrinsicHeight(
      child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(
          width: 34,
          child: Column(children: [
            Expanded(flex: 0, child: Container(width: 3, height: 6, color: first ? Colors.transparent : cs.outlineVariant)),
            Container(width: 26, height: 26, decoration: BoxDecoration(color: c, shape: BoxShape.circle), child: Icon(statusIcon(item.newStatus), size: 16, color: Colors.white)),
            Expanded(child: Container(width: 3, color: last ? Colors.transparent : cs.outlineVariant)),
          ]),
        ),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.only(bottom: 16, left: 4),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Text(item.oldStatus == null ? 'REPORTED' : statusLabel(item.newStatus), style: FX.head(size: 21, color: c)),
                if (item.oldStatus != null) Text('   from ${statusLabel(item.oldStatus!)}', style: FX.mono(size: 10.5, color: cs.onSurfaceVariant, weight: FontWeight.w400)),
              ]),
              const SizedBox(height: 1),
              Text('${item.changedByName} · ${item.changedByRole == 'TECHNICIAN' ? 'TECH' : 'RESIDENT'}  ·  ${fmtDateTime(item.changedAt)}', style: FX.mono(size: 11, color: cs.onSurfaceVariant, weight: FontWeight.w400)),
              if (item.note != null && item.note!.isNotEmpty) ...[
                const SizedBox(height: 6),
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(color: cs.surfaceContainerHigh, borderRadius: BorderRadius.circular(10), border: Border(left: BorderSide(color: c, width: 4))),
                  child: Text(item.note!, style: const TextStyle(height: 1.35)),
                ),
              ],
            ]),
          ),
        ),
      ]),
    );
  }
}
