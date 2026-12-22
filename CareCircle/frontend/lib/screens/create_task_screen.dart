import '../widgets/press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/member.dart';
import '../utils/app_theme.dart';
import '../utils/constants.dart';
import '../utils/format.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/create_task_viewmodel.dart';
import '../viewmodels/household_viewmodel.dart';
import '../viewmodels/tasks_viewmodel.dart';
import '../widgets/common.dart';

/// "New task": pick an emoji category, name it, choose WHO does it, WHEN, how many stars it is worth and whether it repeats
/// (with an optional "take turns" chore wheel). Grown-ups can assign to anyone; kids can only pick themselves, and the other
/// avatars show a lock (the server enforces this too and answers 403 if anyone tries).
class CreateTaskScreen extends StatelessWidget {
  const CreateTaskScreen({super.key});

  /// The form owns a short-lived view model (the choices and the kid/grown-up rule); the typed text stays in the controllers below.
  @override
  Widget build(BuildContext context) => ChangeNotifierProvider(
        create: (c) => CreateTaskViewModel(c.read<TasksViewModel>(), c.read<AuthViewModel>().me!, viewing: c.read<TasksViewModel>().viewingId),
        child: const _TaskForm(),
      );
}

class _TaskForm extends StatefulWidget {
  const _TaskForm();
  @override
  State<_TaskForm> createState() => _TaskFormState();
}

class _TaskFormState extends State<_TaskForm> {
  final _key = GlobalKey<FormState>();
  final _title = TextEditingController();
  final _notes = TextEditingController();
  Map<String, String> _server = {}; // the backend's field errors, shown by the validators below

  CreateTaskViewModel get _vm => context.read<CreateTaskViewModel>();

  @override
  void dispose() {
    _title.dispose();
    _notes.dispose();
    super.dispose();
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    // Past dates are allowed on purpose (the brief wants overdue tasks to be demonstrable).
    final d = await showDatePicker(context: context, initialDate: _vm.due, firstDate: now.subtract(const Duration(days: 30)), lastDate: now.add(const Duration(days: 365)));
    if (d != null) _vm.pickedDate(d);
  }

  Future<void> _submit() async {
    final vm = _vm;
    setState(() => _server = {});
    final choicesOk = vm.validateChoices();
    final formOk = _key.currentState!.validate();
    if (!formOk || !choicesOk) { HapticFeedback.heavyImpact(); return; }
    final nav = Navigator.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final who = context.read<HouseholdViewModel>().memberById(vm.assigneeId!)?.firstName ?? 'them';
    final outcome = await vm.submit(title: _title.text, notes: _notes.text);
    if (!mounted) return;
    if (outcome.ok) {
      HapticFeedback.mediumImpact();
      nav.pop();
      messenger.showSnackBar(SnackBar(content: Text('Added for $who ✨')));
    } else {
      HapticFeedback.vibrate();
      setState(() => _server = outcome.errors);
      if (outcome.message != null) messenger.showSnackBar(SnackBar(content: Text(outcome.message!))); // e.g. 403 "kids can only create tasks for themselves"
      _key.currentState?.validate();
    }
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<CreateTaskViewModel>();
    final household = context.watch<HouseholdViewModel>();
    final category = vm.category, assigneeId = vm.assigneeId, due = vm.due, dueChip = vm.dueChip, priority = vm.priority;
    final recurrence = vm.recurrence, rotate = vm.rotate, busy = vm.busy, categoryError = vm.categoryError, assigneeError = vm.assigneeError;
    final cs = Theme.of(context).colorScheme;
    final past = vm.dueIsPast;

    return Scaffold(
      appBar: AppBar(leading: IconButton(tooltip: 'Close', icon: const Icon(Icons.close_rounded), onPressed: () => Navigator.pop(context)), title: const Text('New task')),
      body: Form(
        key: _key,
        child: ListView(padding: const EdgeInsets.fromLTRB(20, 4, 20, 30), children: [
          _label('What kind of task?', cs),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final c in categories)
              PressScale(
                onTap: () { HapticFeedback.selectionClick(); vm.setCategory(c); },
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                  decoration: BoxDecoration(
                    color: category == c ? categoryColor(c) : cs.surfaceContainerLow,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: category == c ? categoryColor(c) : cs.outlineVariant, width: 2),
                  ),
                  child: Row(mainAxisSize: MainAxisSize.min, children: [Text(categoryEmoji(c), style: const TextStyle(fontSize: 20)), const SizedBox(width: 6), Text(c, style: TextStyle(fontWeight: FontWeight.w800, color: category == c ? CC.plum : cs.onSurface))]),
                ),
              ),
          ]),
          if (categoryError != null) _err(categoryError),
          if (_server['category'] != null) _err(_server['category']!),
          const SizedBox(height: 18),
          TextFormField(
            controller: _title,
            maxLength: 100,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(labelText: 'What needs doing?', hintText: 'e.g. Take out the recycling', prefixIcon: Icon(Icons.edit_outlined)),
            validator: (v) => _server['title'] ?? (v == null || v.trim().isEmpty ? 'Give the task a name' : null),
          ),
          const SizedBox(height: 6),
          TextFormField(
            controller: _notes,
            maxLength: 500,
            minLines: 2,
            maxLines: 4,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(labelText: 'Notes (optional)', alignLabelWithHint: true, prefixIcon: Padding(padding: EdgeInsets.only(bottom: 36), child: Icon(Icons.notes))),
            validator: (_) => _server['description'],
          ),
          const SizedBox(height: 10),
          _label('Who should do it?', cs),
          SizedBox(
            height: 96,
            child: ListView(scrollDirection: Axis.horizontal, children: [
              for (final m in household.members)
                _WhoBubble(
                  member: m,
                  selected: assigneeId == m.id,
                  locked: !vm.canPick(m.id),
                  onTap: () {
                    if (!vm.canPick(m.id)) {
                      HapticFeedback.heavyImpact();
                      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text(CreateTaskViewModel.kidsBlockedMessage)));
                      return;
                    }
                    HapticFeedback.selectionClick();
                    vm.setAssignee(m.id);
                  },
                ),
            ]),
          ),
          if (assigneeError != null) _err(assigneeError),
          if (_server['assigneeId'] != null) _err(_server['assigneeId']!),
          const SizedBox(height: 12),
          _label('When is it due?', cs),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final (label, date) in vm.quickDueOptions) _Chip(label, dueChip == label, () => vm.quickDue(label, date)),
            _Chip(dueChip == 'Pick' ? fmtDay(due) : 'Pick a date', dueChip == 'Pick', _pickDate, icon: Icons.calendar_month),
          ]),
          if (past) Padding(padding: const EdgeInsets.only(top: 8), child: Text('That date has passed, so this task will start as overdue ⏰', style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w700))),
          if (_server['dueDate'] != null) _err(_server['dueDate']!),
          const SizedBox(height: 18),
          _label('How big a job is it?', cs),
          Row(children: [
            for (final (p, stars, pts) in [('LOW', '⭐', 5), ('MEDIUM', '⭐⭐', 10), ('HIGH', '⭐⭐⭐', 20)])
              Expanded(
                child: Padding(
                  padding: EdgeInsets.only(right: p == 'HIGH' ? 0 : 8),
                  child: PressScale(
                    onTap: () { HapticFeedback.selectionClick(); vm.setPriority(p); },
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 200),
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      decoration: BoxDecoration(color: priority == p ? priorityColor(p).withValues(alpha: .3) : cs.surfaceContainerLow, borderRadius: BorderRadius.circular(20), border: Border.all(color: priority == p ? priorityColor(p) : cs.outlineVariant, width: priority == p ? 3 : 1.8)),
                      child: Column(children: [Text(stars, style: const TextStyle(fontSize: 15)), const SizedBox(height: 2), Text('$pts pts', style: CC.head(size: 19, color: cs.onSurface)), Text(p == 'LOW' ? 'Quick' : p == 'MEDIUM' ? 'Normal' : 'Big job', style: TextStyle(color: cs.onSurfaceVariant, fontSize: 12, fontWeight: FontWeight.w700))]),
                    ),
                  ),
                ),
              ),
          ]),
          const SizedBox(height: 4),
          Text('+5 bonus points for finishing on time', style: TextStyle(color: cs.onSurfaceVariant, fontSize: 12.5, fontWeight: FontWeight.w700)),
          const SizedBox(height: 18),
          _label('Does it repeat?', cs),
          Row(children: [
            for (final (r, label) in [('NONE', 'Once'), ('DAILY', 'Every day'), ('WEEKLY', 'Every week')])
              Expanded(
                child: Padding(
                  padding: EdgeInsets.only(right: r == 'WEEKLY' ? 0 : 8),
                  child: PressScale(
                    onTap: () { HapticFeedback.selectionClick(); vm.setRecurrence(r); },
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 200),
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(color: recurrence == r ? CC.coral : cs.surfaceContainerLow, borderRadius: BorderRadius.circular(18), border: Border.all(color: recurrence == r ? CC.coral : cs.outlineVariant, width: 2)),
                      child: Text(label, style: CC.head(size: 16, color: recurrence == r ? Colors.white : cs.onSurface)),
                    ),
                  ),
                ),
              ),
          ]),
          AnimatedSize(
            duration: const Duration(milliseconds: 240),
            curve: Curves.easeOut,
            child: recurrence == 'NONE'
                ? const SizedBox(width: double.infinity)
                : Padding(
                    padding: const EdgeInsets.only(top: 10),
                    child: Container(
                      padding: const EdgeInsets.fromLTRB(14, 6, 6, 6),
                      decoration: BoxDecoration(color: CC.lilac.withValues(alpha: .22), borderRadius: BorderRadius.circular(20)),
                      child: Row(children: [
                        const Text('🔄', style: TextStyle(fontSize: 24)),
                        const SizedBox(width: 10),
                        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('Take turns', style: CC.head(size: 18, color: cs.onSurface)), Text('Each time it is done, the next one goes to the next person', style: TextStyle(color: cs.onSurfaceVariant, fontSize: 12.5, height: 1.3))])),
                        Switch(value: rotate, activeThumbColor: Colors.white, activeTrackColor: CC.coral, onChanged: (v) { HapticFeedback.selectionClick(); vm.setRotate(v); }),
                      ]),
                    ),
                  ),
          ),
          if (_server['rotate'] != null) _err(_server['rotate']!),
          if (_server['recurrence'] != null) _err(_server['recurrence']!),
          const SizedBox(height: 24),
          FilledButton(
            onPressed: busy ? null : _submit,
            child: busy ? const SizedBox(width: 26, height: 26, child: CircularProgressIndicator(strokeWidth: 3, color: Colors.white)) : const Text('Add task ✨'),
          ),
        ]),
      ),
    );
  }

  Widget _label(String t, ColorScheme cs) => Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(t, style: CC.head(size: 20, color: cs.onSurface)));
  Widget _err(String t) => Padding(padding: const EdgeInsets.only(top: 6), child: Text(t, style: const TextStyle(color: CC.alarm, fontWeight: FontWeight.w800)));
}

class _Chip extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;
  final IconData? icon;
  const _Chip(this.label, this.selected, this.onTap, {this.icon});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return PressScale(
      selected: selected,
      onTap: () { HapticFeedback.selectionClick(); onTap(); },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(color: selected ? CC.coral : cs.surfaceContainerLow, borderRadius: BorderRadius.circular(18), border: Border.all(color: selected ? CC.coral : cs.outlineVariant, width: 2)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          if (icon != null) ...[Icon(icon, size: 18, color: selected ? Colors.white : cs.onSurface), const SizedBox(width: 5)],
          Text(label, style: CC.head(size: 16, color: selected ? Colors.white : cs.onSurface)),
        ]),
      ),
    );
  }
}

class _WhoBubble extends StatelessWidget {
  final Member member;
  final bool selected, locked;
  final VoidCallback onTap;
  const _WhoBubble({required this.member, required this.selected, required this.locked, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return PressScale(
      selected: selected,
      onTap: onTap,
      child: Container(
        width: 78,
        margin: const EdgeInsets.only(right: 8),
        color: Colors.transparent,
        child: Opacity(
          opacity: locked ? .45 : 1,
          child: Column(children: [
            AnimatedScale(
              scale: selected ? 1.12 : 1,
              duration: const Duration(milliseconds: 220),
              curve: Curves.easeOutBack,
              child: Stack(alignment: Alignment.bottomRight, children: [
                Avatar(emoji: member.avatarEmoji, color: member.color, size: 58, ring: selected),
                if (locked) Container(padding: const EdgeInsets.all(3), decoration: BoxDecoration(color: cs.surface, shape: BoxShape.circle), child: const Icon(Icons.lock, size: 14)),
                if (selected) Container(padding: const EdgeInsets.all(2), decoration: const BoxDecoration(color: CC.sage, shape: BoxShape.circle), child: const Icon(Icons.check, size: 16, color: Colors.white)),
              ]),
            ),
            const SizedBox(height: 6),
            Text(member.firstName, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontWeight: selected ? FontWeight.w900 : FontWeight.w600, fontSize: 13)),
          ]),
        ),
      ),
    );
  }
}
