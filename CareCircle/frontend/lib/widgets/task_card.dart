import 'press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/task.dart';
import '../utils/app_theme.dart';
import '../utils/format.dart';
import '../viewmodels/tasks_viewmodel.dart';
import 'common.dart';
import 'fx.dart';

/// A task as a "sticker": a coloured category bubble, the title, a due chip, who it is for and what it is worth, and a big
/// round check on the right. Tapping the check completes the task (a "+15 ⭐" bubble floats up); tapping a done task's check
/// reopens it. If the signed-in member is not allowed (the SERVER decides: canComplete / canReopen), the check is dimmed.
class TaskCard extends StatefulWidget {
  final Task task;
  final VoidCallback onTap;
  final bool showAssignee;
  final VoidCallback? onAllDoneToday; // called after a completion if it was the last task due today for the viewing member
  const TaskCard({super.key, required this.task, required this.onTap, this.showAssignee = true, this.onAllDoneToday});
  @override
  State<TaskCard> createState() => _TaskCardState();
}

class _TaskCardState extends State<TaskCard> with SingleTickerProviderStateMixin {
  late final AnimationController _bounce = AnimationController(vsync: this, duration: const Duration(milliseconds: 420));
  final _checkKey = GlobalKey();
  bool _busy = false;

  @override
  void dispose() { _bounce.dispose(); super.dispose(); }

  Future<void> _toggle() async {
    final t = widget.task;
    final tasks = context.read<TasksViewModel>();
    final messenger = ScaffoldMessenger.of(context);
    final box = _checkKey.currentContext?.findRenderObject() as RenderBox?;
    final origin = box?.localToGlobal(box.size.center(Offset.zero));
    setState(() => _busy = true);
    // The view model returns the result (or the server's message) instead of throwing: the card only reacts to it.
    if (!t.done) {
      final result = await tasks.complete(t);
      final c = result.completion;
      if (c == null) {
        messenger.showSnackBar(SnackBar(content: Text(result.error ?? 'Could not complete the task')));
      } else {
        HapticFeedback.mediumImpact();
        _bounce.forward(from: 0);
        if (c.pointsAwarded > 0 && origin != null && mounted) showPointsPop(context, '+${c.pointsAwarded} ⭐', origin);
        if (mounted) {
          if (c.next != null) {
            messenger..clearSnackBars()..showSnackBar(SnackBar(content: Text('Next one scheduled for ${c.next!.assignee.firstName}, ${dueText(c.next!).toLowerCase()} 🔁')));
          }
          // Celebrate when nothing is left due today (or overdue) for the member being viewed.
          if (tasks.leftToday == 0) widget.onAllDoneToday?.call();
        }
      }
    } else {
      final error = await tasks.reopen(t);
      if (error != null) {
        messenger.showSnackBar(SnackBar(content: Text(error)));
      } else {
        HapticFeedback.selectionClick();
      }
    }
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    final t = widget.task;
    final cs = Theme.of(context).colorScheme;
    final cat = categoryColor(t.category);
    final allowed = t.done ? t.canReopen : t.canComplete;
    final (dueColor, dueBg) = t.done
        ? (CC.sage, CC.sage.withValues(alpha: .18))
        : t.overdue ? (CC.alarm, CC.alarm.withValues(alpha: .14)) : t.dueToday ? (const Color(0xFFB07A00), CC.butter.withValues(alpha: .3)) : (cs.onSurfaceVariant, cs.surfaceContainerHigh);

    return Material(
      color: cs.surfaceContainerLow,
      borderRadius: BorderRadius.circular(26),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: widget.onTap,
        child: Container(
          padding: const EdgeInsets.fromLTRB(12, 12, 12, 12),
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(26), border: Border.all(color: t.overdue ? CC.alarm.withValues(alpha: .5) : cs.outlineVariant, width: 1.8)),
          child: Row(children: [
            Container(
              width: 54, height: 54,
              alignment: Alignment.center,
              decoration: BoxDecoration(color: cat.withValues(alpha: t.done ? .25 : .4), borderRadius: BorderRadius.circular(20)),
              child: Text(categoryEmoji(t.category), style: TextStyle(fontSize: 28, color: t.done ? Colors.white54 : null)),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(t.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: CC.head(size: 19, color: t.done ? cs.onSurfaceVariant : cs.onSurface).copyWith(decoration: t.done ? TextDecoration.lineThrough : null)),
                const SizedBox(height: 5),
                Wrap(spacing: 6, runSpacing: 4, crossAxisAlignment: WrapCrossAlignment.center, children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(color: dueBg, borderRadius: BorderRadius.circular(10)),
                    child: Text(dueText(t), style: TextStyle(color: dueColor, fontWeight: FontWeight.w800, fontSize: 12)),
                  ),
                  if (widget.showAssignee) Row(mainAxisSize: MainAxisSize.min, children: [Avatar.profile(t.assignee, size: 22), const SizedBox(width: 4), Text(t.assignee.firstName, style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w700, fontSize: 12.5))]),
                  Text('⭐ ${t.points}', style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w800, fontSize: 12.5)),
                  if (t.repeats) Icon(t.rotate ? Icons.sync : Icons.repeat, size: 16, color: cs.onSurfaceVariant),
                ]),
              ]),
            ),
            const SizedBox(width: 8),
            // The check: outline when open, filled sage when done, dimmed when this member is not allowed to change it.
            Tooltip(
              message: allowed ? (t.done ? 'Reopen' : 'Mark done') : (t.done ? 'Only the assignee or a grown-up can reopen this' : 'Only the assignee or a grown-up can complete this'),
              child: PressScale(
                key: _checkKey,
                onTap: allowed && !_busy ? _toggle : () { HapticFeedback.heavyImpact(); if (!allowed) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t.done ? 'Only ${t.assignee.firstName} or a grown-up can reopen this task' : 'Only ${t.assignee.firstName} or a grown-up can complete this task'))); },
                child: ScaleTransition(
                  scale: TweenSequence([TweenSequenceItem(tween: Tween(begin: 1.0, end: 1.3).chain(CurveTween(curve: Curves.easeOut)), weight: 35), TweenSequenceItem(tween: Tween(begin: 1.3, end: 1.0).chain(CurveTween(curve: Curves.bounceOut)), weight: 65)]).animate(_bounce),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 260),
                    width: 52, height: 52,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: t.done ? CC.sage : Colors.transparent,
                      border: Border.all(color: t.done ? CC.sage : allowed ? cs.outline : cs.outlineVariant, width: 3),
                    ),
                    child: _busy
                        ? const Padding(padding: EdgeInsets.all(14), child: CircularProgressIndicator(strokeWidth: 3, color: CC.coral))
                        : Icon(t.done ? Icons.check_rounded : (allowed ? null : Icons.lock_outline), color: t.done ? Colors.white : cs.outline, size: t.done ? 30 : 20),
                  ),
                ),
              ),
            ),
          ]),
        ),
      ),
    );
  }
}
