import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import '../models/task.dart';
import '../utils/app_theme.dart';
import '../viewmodels/today_viewmodel.dart';
import '../widgets/common.dart';
import '../widgets/fx.dart';
import '../widgets/member_strip.dart';
import '../widgets/task_card.dart';
import 'task_details_screen.dart';

/// "Today": the dashboard for whoever is selected in the member strip (you, by default).
/// A progress ring with a mood face, the backend's counts (due today / overdue / done today), a streak and points,
/// then overdue, due-today, coming-up and done-today tasks. Tap the round check on any task to complete it.
class TodayScreen extends StatelessWidget {
  const TodayScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<TodayViewModel>();
    final cs = Theme.of(context).colorScheme;
    final s = vm.summary;
    final viewing = vm.viewing;
    final data = vm.data; // the sections and the progress ring numbers are worked out by the service
    final overdue = data.overdue, today = data.today, soon = data.soon, doneToday = data.doneToday;
    final done = data.done, need = data.need, progress = data.progress;
    final title = vm.title;

    void celebrate() {
      showConfetti(context);
      ScaffoldMessenger.of(context)..clearSnackBars()..showSnackBar(const SnackBar(content: Text('All done for today! Amazing teamwork 🎉')));
    }

    return RefreshIndicator(
      color: CC.coral,
      onRefresh: vm.refresh,
      child: ListView(padding: const EdgeInsets.only(bottom: 120), children: [
        const MemberStrip(),
        const SizedBox(height: 10),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: FadeSlideIn(
            index: 0,
            child: Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [CC.coral.withValues(alpha: .22), CC.butter.withValues(alpha: .22)]),
                borderRadius: BorderRadius.circular(32),
                border: Border.all(color: CC.coral.withValues(alpha: .35), width: 2),
              ),
              child: Row(children: [
                ProgressRing(
                  size: 132,
                  progress: progress,
                  color: progress >= 1 ? CC.sage : CC.coral,
                  child: Column(mainAxisSize: MainAxisSize.min, children: [
                    Text(moodFor(progress, anyWork: need > 0), style: const TextStyle(fontSize: 38)),
                    Text(need == 0 ? 'free!' : '$done/$need', style: CC.head(size: 18, color: cs.onSurface)),
                  ]),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(title, style: CC.head(size: 26, color: cs.onSurface)),
                    const SizedBox(height: 4),
                    Text(need == 0 ? 'Nothing due today. Enjoy!' : progress >= 1 ? 'Everything is done!' : '${need - done} to go. You can do it!', style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w700)),
                    const SizedBox(height: 10),
                    if (viewing != null)
                      Wrap(spacing: 8, runSpacing: 6, children: [
                        _Chip('🔥 ${viewing.streak}-day streak', CC.coral),
                        _Chip('⭐ ${viewing.pointsThisWeek} this week', CC.butter),
                      ]),
                  ]),
                ),
              ]),
            ),
          ),
        ),
        const SizedBox(height: 12),
        // Backend summary tiles.
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: Row(children: [
            Expanded(child: FadeSlideIn(index: 1, child: _Tile('Due today', s?.dueToday ?? 0, CC.butter, '📅'))),
            const SizedBox(width: 10),
            Expanded(child: FadeSlideIn(index: 2, child: _Tile('Overdue', s?.overdue ?? 0, CC.alarm, '⏰'))),
            const SizedBox(width: 10),
            Expanded(child: FadeSlideIn(index: 3, child: _Tile('Done today', s?.completedToday ?? 0, CC.sage, '✅'))),
          ]),
        ),
        if (!vm.hasTasks)
          const SizedBox(height: 320, child: EmptyView(emoji: '😎', title: 'Nothing here yet', subtitle: 'Tap "New task" to add the first chore.'))
        else ...[
          if (overdue.isNotEmpty) _section(context, '⏰ Overdue', overdue, CC.alarm, celebrate),
          if (today.isNotEmpty) _section(context, '📅 Due today', today, cs.onSurface, celebrate),
          if (today.isEmpty && overdue.isEmpty) Padding(padding: const EdgeInsets.fromLTRB(20, 22, 20, 0), child: Center(child: Text('Nothing due today 🎉', style: CC.head(size: 20, color: cs.onSurfaceVariant)))),
          if (soon.isNotEmpty) _section(context, '🔜 Coming up', soon, cs.onSurface, celebrate),
          if (doneToday.isNotEmpty) _section(context, '✅ Done today', doneToday, CC.sage, celebrate),
        ],
      ]),
    );
  }

  Widget _section(BuildContext context, String title, List<Task> list, Color color, VoidCallback celebrate) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 22, 20, 0),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('$title  ${list.length}', style: CC.head(size: 22, color: color)),
          const SizedBox(height: 10),
          for (final (i, t) in list.indexed)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: FadeSlideIn(index: i, child: TaskCard(task: t, onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => TaskDetailsScreen(taskId: t.id))), onAllDoneToday: celebrate)),
            ),
        ]),
      );
}

class _Chip extends StatelessWidget {
  final String text;
  final Color color;
  const _Chip(this.text, this.color);
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(color: color.withValues(alpha: .25), borderRadius: BorderRadius.circular(14)),
        child: Text(text, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12.5)),
      );
}

class _Tile extends StatelessWidget {
  final String label, emoji;
  final int value;
  final Color color;
  const _Tile(this.label, this.value, this.color, this.emoji);
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.fromLTRB(12, 12, 8, 12),
        decoration: BoxDecoration(color: color.withValues(alpha: .18), borderRadius: BorderRadius.circular(22)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(emoji, style: const TextStyle(fontSize: 22)),
          const SizedBox(height: 2),
          CountUp(value, style: CC.head(size: 34, color: Theme.of(context).colorScheme.onSurface)),
          Text(label, style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12, color: Theme.of(context).colorScheme.onSurfaceVariant)),
        ]),
      );
}
