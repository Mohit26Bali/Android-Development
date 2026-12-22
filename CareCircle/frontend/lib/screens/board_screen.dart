import '../widgets/press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../utils/app_theme.dart';
import '../viewmodels/board_viewmodel.dart';
import '../widgets/common.dart';
import '../widgets/member_strip.dart';
import '../widgets/task_card.dart';
import 'task_details_screen.dart';

/// The family board: every household task, filtered by the member strip and by status, grouped by when it is due.
/// (The brief's "task board / list: title, assignee, due date, priority and status; filter by status/member".)
class BoardScreen extends StatelessWidget {
  const BoardScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<BoardViewModel>();
    final cs = Theme.of(context).colorScheme;
    final status = vm.statusIndex; // 0 open, 1 done, 2 all
    final query = vm.query;
    final groups = vm.groups; // already filtered, grouped by due date and in display order

    return RefreshIndicator(
      color: CC.coral,
      onRefresh: vm.refresh,
      child: ListView(padding: const EdgeInsets.only(bottom: 120), children: [
        const MemberStrip(),
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 10),
          child: TextField(
            onChanged: vm.setQuery,
            decoration: InputDecoration(
              hintText: 'Search tasks, categories or people',
              prefixIcon: const Icon(Icons.search),
              suffixIcon: query.isEmpty ? null : IconButton(tooltip: 'Clear search', icon: const Icon(Icons.close), onPressed: () => vm.setQuery('')),
            ),
          ),
        ),
        // Status segments.
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: Container(
            height: 52,
            padding: const EdgeInsets.all(5),
            decoration: BoxDecoration(color: cs.surfaceContainerHigh, borderRadius: BorderRadius.circular(22)),
            child: Stack(children: [
              AnimatedAlign(
                duration: const Duration(milliseconds: 280),
                curve: Curves.easeOutBack,
                alignment: Alignment(-1 + status * 1.0, 0),
                child: FractionallySizedBox(widthFactor: 1 / 3, child: Container(decoration: BoxDecoration(color: CC.coral, borderRadius: BorderRadius.circular(18)))),
              ),
              Row(children: [
                for (final (i, label, n) in [(0, 'Open', vm.count(0)), (1, 'Done', vm.count(1)), (2, 'All', vm.count(2))])
                  Expanded(
                    child: PressScale(
                      behavior: HitTestBehavior.opaque,
                      onTap: () { HapticFeedback.selectionClick(); vm.setStatus(i); },
                      child: Center(child: Text('$label  $n', style: CC.head(size: 16, color: status == i ? Colors.white : cs.onSurface))),
                    ),
                  ),
              ]),
            ]),
          ),
        ),
        if (!vm.anyShown)
          SizedBox(
            height: 320,
            child: EmptyView(
              emoji: status == 1 ? '🌱' : '🎈',
              title: status == 1 ? 'Nothing done yet' : !vm.hasTasks ? 'No tasks' : 'Nothing matches',
              subtitle: status == 1 ? 'Completed tasks will show up here.' : !vm.hasTasks ? 'Add a task with the "New task" button.' : 'Try another search or switch the filter.',
            ),
          )
        else
          for (final (key, list) in groups)
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 20, 20, 0),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('$key  ${list.length}', style: CC.head(size: 22, color: key.startsWith('⏰') ? CC.alarm : cs.onSurface)),
                  const SizedBox(height: 10),
                  for (final (i, t) in list.indexed)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: FadeSlideIn(index: i, child: TaskCard(task: t, onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => TaskDetailsScreen(taskId: t.id))))),
                    ),
                ]),
              ),
      ]),
    );
  }
}
