import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/activity.dart';
import '../models/task.dart';
import '../utils/app_theme.dart';
import '../utils/format.dart';
import '../viewmodels/view_model_factory.dart';
import '../viewmodels/household_viewmodel.dart';
import '../viewmodels/task_details_viewmodel.dart';
import '../viewmodels/tasks_viewmodel.dart';
import '../widgets/common.dart';
import '../widgets/fx.dart';

/// One task in full: a big emoji header, who/when/how-big facts, notes, and the activity timeline. The action buttons follow
/// the SERVER'S permissions (canComplete / canReopen / canReassign / canDelete), so a kid never sees a button they cannot use.
class TaskDetailsScreen extends StatelessWidget {
  final int taskId;
  const TaskDetailsScreen({super.key, required this.taskId});

  /// The page owns a short-lived view model (the activity timeline and the actions); the task itself comes live from the tasks view model.
  @override
  Widget build(BuildContext context) => ChangeNotifierProvider(
        create: (c) => c.read<ViewModelFactory>().taskDetails(c.read<TasksViewModel>(), taskId),
        child: const _DetailsBody(),
      );
}

class _DetailsBody extends StatefulWidget {
  const _DetailsBody();
  @override
  State<_DetailsBody> createState() => _DetailsBodyState();
}

class _DetailsBodyState extends State<_DetailsBody> {
  TaskDetailsViewModel get _vm => context.read<TaskDetailsViewModel>();

  /// Shows the server's message for a failed action, or the success text.
  void _report(ScaffoldMessengerState messenger, String? error, {String? ok}) {
    final text = error ?? ok;
    if (text != null) messenger.showSnackBar(SnackBar(content: Text(text)));
  }

  Future<void> _complete(Task t) async {
    final messenger = ScaffoldMessenger.of(context);
    final size = MediaQuery.of(context).size;
    final r = await _vm.complete(t);
    final c = r.completion;
    if (c == null) {
      _report(messenger, r.error);
      return;
    }
    HapticFeedback.heavyImpact();
    if (mounted) {
      showPointsPop(context, '+${c.pointsAwarded} ⭐', Offset(size.width / 2, size.height * .55));
      showConfetti(context);
      if (c.next != null) messenger.showSnackBar(SnackBar(content: Text('Next one is ready for ${c.next!.assignee.firstName}, ${dueText(c.next!).toLowerCase()} 🔁')));
    }
  }

  Future<void> _reassign(Task t) async {
    final household = context.read<HouseholdViewModel>();
    final picked = await showModalBottomSheet<int>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Who should do it?', style: CC.head(size: 26)),
            const SizedBox(height: 12),
            for (final m in household.members)
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: Avatar(emoji: m.avatarEmoji, color: m.color, size: 46, ring: m.id == t.assignee.id),
                title: Text(m.name, style: const TextStyle(fontWeight: FontWeight.w800)),
                subtitle: Text('${m.roleLabel} · ${m.openTasks} open'),
                trailing: m.id == t.assignee.id ? const Icon(Icons.check_circle, color: CC.sage) : null,
                onTap: () => Navigator.pop(ctx, m.id),
              ),
          ]),
        ),
      ),
    );
    if (picked == null || picked == t.assignee.id || !mounted) return;
    final messenger = ScaffoldMessenger.of(context);
    final error = await _vm.assign(t, picked);
    _report(messenger, error, ok: 'Reassigned to ${household.memberById(picked)?.firstName ?? 'them'}');
  }

  Future<void> _delete(Task t) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        icon: const Text('🗑️', style: TextStyle(fontSize: 40)),
        title: const Text('Delete this task?'),
        content: Text('"${t.title}" and its history will be removed for everyone.'),
        actionsAlignment: MainAxisAlignment.spaceBetween,
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Keep it')),
          FilledButton(style: FilledButton.styleFrom(minimumSize: const Size(110, 46)), onPressed: () => Navigator.pop(ctx, true), child: const Text('Delete')),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    final nav = Navigator.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final error = await _vm.delete(t);
    if (error == null) nav.pop();
    _report(messenger, error, ok: 'Task deleted');
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<TaskDetailsViewModel>();
    final t = vm.task;
    final busy = vm.busy;
    final cs = Theme.of(context).colorScheme;
    if (t == null) return Scaffold(appBar: AppBar(), body: const EmptyView(emoji: '🔍', title: 'Task not found', subtitle: 'It may have been deleted.'));

    final cat = categoryColor(t.category);

    return Scaffold(
      appBar: AppBar(
        actions: [if (t.canDelete) IconButton(tooltip: 'Delete', icon: const Icon(Icons.delete_outline), onPressed: () => _delete(t))],
      ),
      body: ListView(padding: const EdgeInsets.fromLTRB(20, 0, 20, 30), children: [
        // Big header.
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(color: cat.withValues(alpha: .3), borderRadius: BorderRadius.circular(32)),
          child: Column(children: [
            Text(categoryEmoji(t.category), style: const TextStyle(fontSize: 64)),
            const SizedBox(height: 8),
            Text(t.title, textAlign: TextAlign.center, style: CC.head(size: 30, color: cs.onSurface).copyWith(decoration: t.done ? TextDecoration.lineThrough : null)),
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
              decoration: BoxDecoration(color: t.done ? CC.sage : t.overdue ? CC.alarm : CC.butter, borderRadius: BorderRadius.circular(16)),
              child: Text(dueText(t), style: TextStyle(color: t.done || t.overdue ? Colors.white : CC.plum, fontWeight: FontWeight.w900)),
            ),
          ]),
        ),
        const SizedBox(height: 14),
        Row(children: [
          Expanded(
            child: _Fact(
              label: 'Assigned to',
              onTap: t.canReassign ? () => _reassign(t) : null,
              trailing: t.canReassign ? const Icon(Icons.swap_horiz_rounded, size: 20) : null,
              child: Row(children: [Avatar.profile(t.assignee, size: 34), const SizedBox(width: 8), Expanded(child: Text(t.assignee.firstName, style: CC.head(size: 18, color: cs.onSurface)))]),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(child: _Fact(label: t.done ? 'Points earned' : 'Worth', child: Text('⭐ ${t.points}', style: CC.head(size: 22, color: cs.onSurface)))),
        ]),
        const SizedBox(height: 10),
        Row(children: [
          Expanded(child: _Fact(label: 'Size', child: Text('${priorityStars(t.priority)}  ${t.priority == 'LOW' ? 'Quick' : t.priority == 'MEDIUM' ? 'Normal' : 'Big job'}', style: const TextStyle(fontWeight: FontWeight.w800)))),
          const SizedBox(width: 10),
          Expanded(
            child: _Fact(
              label: 'Repeats',
              child: Text(!t.repeats ? 'Once' : '${t.recurrence == 'DAILY' ? 'Every day' : 'Every week'}${t.rotate ? ' 🔄' : ''}', style: const TextStyle(fontWeight: FontWeight.w800)),
            ),
          ),
        ]),
        if (t.description != null && t.description!.isNotEmpty) ...[
          const SizedBox(height: 14),
          Card(child: Padding(padding: const EdgeInsets.all(16), child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [const Text('📝 ', style: TextStyle(fontSize: 18)), Expanded(child: Text(t.description!, style: const TextStyle(height: 1.45, fontSize: 15.5)))]))),
        ],
        const SizedBox(height: 18),
        // Actions: only the ones the server says this member may use.
        if (t.canComplete)
          FilledButton.icon(
            style: FilledButton.styleFrom(backgroundColor: CC.sage, foregroundColor: CC.plum),
            onPressed: busy ? null : () => _complete(t),
            icon: busy ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 3)) : const Icon(Icons.check_circle_rounded, size: 28),
            label: Text('Mark done  +${t.points} ⭐'),
          )
        else if (t.canReopen)
          OutlinedButton.icon(onPressed: busy ? null : () async { final m = ScaffoldMessenger.of(context); _report(m, await vm.reopen(t), ok: 'Reopened. Points removed'); }, icon: const Icon(Icons.undo_rounded), label: const Text('Reopen task'))
        else if (t.done && t.nextTaskId != null)
          Center(child: Text('This routine already has its next turn scheduled 🔁', style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w700)))
        else if (!t.done)
          Center(child: Text('Only ${t.assignee.firstName} or a grown-up can complete this task', style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w700), textAlign: TextAlign.center)),
        const SizedBox(height: 24),
        Text('What happened', style: CC.head(size: 22, color: cs.onSurface)),
        const SizedBox(height: 10),
        if (vm.loadingActivity)
          const Padding(padding: EdgeInsets.all(20), child: Center(child: CircularProgressIndicator(color: CC.coral)))
        else if (vm.activityError != null)
          Text('Could not load history: ${vm.activityError}', style: const TextStyle(color: CC.alarm))
        else
          Column(children: [for (final (i, a) in vm.activity.indexed) FadeSlideIn(index: i, child: _TimelineRow(a, last: i == vm.activity.length - 1))]),
        const SizedBox(height: 8),
        Text('Added by ${t.createdByName}${t.completedByName != null ? ' · done by ${t.completedByName}' : ''}', textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant, fontSize: 12.5)),
      ]),
    );
  }
}

class _Fact extends StatelessWidget {
  final String label;
  final Widget child;
  final VoidCallback? onTap;
  final Widget? trailing;
  const _Fact({required this.label, required this.child, this.onTap, this.trailing});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Material(
      color: cs.surfaceContainerLow,
      borderRadius: BorderRadius.circular(22),
      child: InkWell(
        borderRadius: BorderRadius.circular(22),
        onTap: onTap == null ? null : () { HapticFeedback.selectionClick(); onTap!(); },
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(22), border: Border.all(color: cs.outlineVariant, width: 1.5)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(label.toUpperCase(), style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w900, fontSize: 10.5, letterSpacing: .8)),
            const SizedBox(height: 6),
            Row(children: [Expanded(child: child), ?trailing]),
          ]),
        ),
      ),
    );
  }
}

class _TimelineRow extends StatelessWidget {
  final Activity a;
  final bool last;
  const _TimelineRow(this.a, {required this.last});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final (emoji, color) = switch (a.action) {
      'COMPLETED' => ('✅', CC.sage),
      'REOPENED' => ('↩️', CC.butter),
      'REASSIGNED' => ('🔀', CC.sky),
      'RECURRED' => ('🔁', CC.lilac),
      _ => ('✨', CC.coral),
    };
    return IntrinsicHeight(
      child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(
          width: 40,
          child: Column(children: [
            Container(width: 34, height: 34, alignment: Alignment.center, decoration: BoxDecoration(color: color.withValues(alpha: .35), shape: BoxShape.circle), child: Text(emoji, style: const TextStyle(fontSize: 17))),
            Expanded(child: Container(width: 3, color: last ? Colors.transparent : cs.outlineVariant)),
          ]),
        ),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.only(bottom: 14, left: 6),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(switch (a.action) { 'COMPLETED' => 'Completed', 'REOPENED' => 'Reopened', 'REASSIGNED' => 'Reassigned', 'RECURRED' => 'Repeat set', _ => 'Created' }, style: CC.head(size: 18, color: cs.onSurface)),
              Text('${a.actorName} · ${fmtDateTime(a.createdAt)}', style: TextStyle(color: cs.onSurfaceVariant, fontSize: 12.5, fontWeight: FontWeight.w600)),
              if (a.note != null && a.note!.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 3), child: Text(a.note!, style: const TextStyle(height: 1.3))),
            ]),
          ),
        ),
      ]),
    );
  }
}
