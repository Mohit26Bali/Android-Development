import 'press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../utils/app_theme.dart';
import '../viewmodels/household_viewmodel.dart';
import '../viewmodels/tasks_viewmodel.dart';
import 'common.dart';

/// The MEMBER SELECTOR from the brief: a row of avatars that chooses whose tasks Today and Board show.
/// The selected avatar gets a ring and a bounce; each shows how many open tasks that person has. "Everyone" shows the whole household.
class MemberStrip extends StatelessWidget {
  const MemberStrip({super.key});

  @override
  Widget build(BuildContext context) {
    final tasks = context.watch<TasksViewModel>();
    final household = context.watch<HouseholdViewModel>();
    final cs = Theme.of(context).colorScheme;
    final openAll = tasks.openCount;

    Widget item({required Widget avatar, required String name, required int open, required bool selected, required VoidCallback onTap}) => PressScale(
          label: '$name, $open open', selected: selected,
          onTap: () { HapticFeedback.selectionClick(); onTap(); },
          child: Container(
            width: 70,
            margin: const EdgeInsets.only(right: 6),
            color: Colors.transparent,
            child: Column(children: [
              AnimatedScale(
                scale: selected ? 1.12 : 1,
                duration: const Duration(milliseconds: 240),
                curve: Curves.easeOutBack,
                child: Badge(isLabelVisible: open > 0, label: Text('$open'), backgroundColor: selected ? CC.coral : cs.outline, child: avatar),
              ),
              const SizedBox(height: 6),
              Text(name, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontWeight: selected ? FontWeight.w900 : FontWeight.w600, fontSize: 12.5, color: selected ? cs.onSurface : cs.onSurfaceVariant)),
              AnimatedContainer(duration: const Duration(milliseconds: 240), height: 4, width: selected ? 22 : 0, margin: const EdgeInsets.only(top: 3), decoration: BoxDecoration(color: CC.coral, borderRadius: BorderRadius.circular(2))),
            ]),
          ),
        );

    return SizedBox(
      height: 98,
      child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.fromLTRB(20, 6, 14, 0), children: [
        item(
          avatar: Container(width: 52, height: 52, alignment: Alignment.center, decoration: BoxDecoration(shape: BoxShape.circle, color: cs.surfaceContainerHigh, border: tasks.viewingId == null ? Border.all(color: Colors.white, width: 3) : null), child: const Text('🏠', style: TextStyle(fontSize: 26))),
          name: 'Everyone',
          open: openAll,
          selected: tasks.viewingId == null,
          onTap: () => tasks.view(null),
        ),
        for (final m in household.members)
          item(
            avatar: Avatar(emoji: m.avatarEmoji, color: m.color, size: 52, ring: tasks.viewingId == m.id),
            name: m.firstName,
            open: m.openTasks,
            selected: tasks.viewingId == m.id,
            onTap: () => tasks.view(m.id),
          ),
      ]),
    );
  }
}
