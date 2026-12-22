import '../widgets/press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/member.dart';
import '../utils/app_theme.dart';
import '../viewmodels/view_model_factory.dart';
import '../viewmodels/add_member_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/home_viewmodel.dart';
import '../viewmodels/household_viewmodel.dart';
import '../viewmodels/tasks_viewmodel.dart';
import '../widgets/common.dart';
import 'home_shell.dart';

/// "Family": this week's leaderboard as an animated podium, then every member with points, streak and open tasks.
/// Tap a member to jump to their tasks on the Board. Grown-ups can add new household members.
class FamilyScreen extends StatelessWidget {
  const FamilyScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final household = context.watch<HouseholdViewModel>();
    final tasks = context.read<TasksViewModel>();
    final home = context.read<HomeViewModel>();
    final auth = context.watch<AuthViewModel>();
    final cs = Theme.of(context).colorScheme;
    final ranked = household.ranked;
    final top = ranked.take(3).toList();
    final maxPts = household.maxPoints;

    return RefreshIndicator(
      color: CC.coral,
      onRefresh: () => home.load(silent: true),
      child: ListView(padding: const EdgeInsets.fromLTRB(20, 8, 20, 120), children: [
        Text('This week\'s leaderboard', style: CC.head(size: 26, color: cs.onSurface)),
        Text('Points from the last 7 days. Finish on time for a +5 bonus!', style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w600)),
        const SizedBox(height: 14),
        if (top.isEmpty)
          const SizedBox(height: 200, child: EmptyView(emoji: '🏆', title: 'No members yet', subtitle: ''))
        else
          Container(
            padding: const EdgeInsets.fromLTRB(10, 22, 10, 14),
            decoration: BoxDecoration(
              gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [CC.butter.withValues(alpha: .28), CC.coral.withValues(alpha: .1)]),
              borderRadius: BorderRadius.circular(32),
              border: Border.all(color: CC.butter.withValues(alpha: .6), width: 2),
            ),
            child: Row(crossAxisAlignment: CrossAxisAlignment.end, mainAxisAlignment: MainAxisAlignment.center, children: [
              // Podium order: 2nd, 1st, 3rd.
              if (top.length > 1) Expanded(child: _PodiumColumn(member: top[1], place: 2, maxPoints: maxPts)),
              Expanded(child: _PodiumColumn(member: top[0], place: 1, maxPoints: maxPts)),
              if (top.length > 2) Expanded(child: _PodiumColumn(member: top[2], place: 3, maxPoints: maxPts)),
            ]),
          ),
        const SizedBox(height: 22),
        Row(children: [
          Expanded(child: Text('The whole crew', style: CC.head(size: 24, color: cs.onSurface))),
          if (auth.isAdult)
            TextButton.icon(
              onPressed: () { HapticFeedback.selectionClick(); showAddMemberSheet(context); },
              icon: const Icon(Icons.person_add_alt_1_rounded, color: CC.coral),
              label: Text('Add member', style: CC.head(size: 15, color: CC.coral)),
            ),
        ]),
        const SizedBox(height: 8),
        for (final (i, m) in ranked.indexed)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: FadeSlideIn(
              index: i,
              child: PressScale(
                onTap: () {
                  HapticFeedback.selectionClick();
                  tasks.view(m.id); // show this person's tasks...
                  tabRequest.value = 1; // ...on the Board
                },
                child: Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(color: cs.surfaceContainerLow, borderRadius: BorderRadius.circular(26), border: Border.all(color: m.id == auth.me?.id ? CC.coral.withValues(alpha: .6) : cs.outlineVariant, width: m.id == auth.me?.id ? 2.5 : 1.8)),
                  child: Row(children: [
                    SizedBox(width: 34, child: Text(m.rank == 1 ? '🥇' : m.rank == 2 ? '🥈' : m.rank == 3 ? '🥉' : '${m.rank}', textAlign: TextAlign.center, style: CC.head(size: m.rank <= 3 ? 26 : 22, color: cs.onSurfaceVariant))),
                    const SizedBox(width: 8),
                    Avatar(emoji: m.avatarEmoji, color: m.color, size: 54),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(m.id == auth.me?.id ? '${m.firstName} (you)' : m.firstName, style: CC.head(size: 20, color: cs.onSurface)),
                        Text(m.adult ? '${m.roleLabel} · grown-up' : m.roleLabel, style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w700, fontSize: 12.5)),
                        const SizedBox(height: 6),
                        Wrap(spacing: 6, runSpacing: 4, children: [
                          _Mini('⭐ ${m.pointsThisWeek}', CC.butter),
                          _Mini('🔥 ${m.streak}', CC.coral),
                          _Mini('📋 ${m.openTasks} open', CC.sky),
                        ]),
                      ]),
                    ),
                    Icon(Icons.chevron_right_rounded, color: cs.outline),
                  ]),
                ),
              ),
            ),
          ),
      ]),
    );
  }
}

class _Mini extends StatelessWidget {
  final String text;
  final Color color;
  const _Mini(this.text, this.color);
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
        decoration: BoxDecoration(color: color.withValues(alpha: .25), borderRadius: BorderRadius.circular(10)),
        child: Text(text, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12)),
      );
}

/// One column of the podium: crown (winner only), bouncing avatar, a bar that GROWS to its height, and the points.
class _PodiumColumn extends StatelessWidget {
  final Member member;
  final int place, maxPoints;
  const _PodiumColumn({required this.member, required this.place, required this.maxPoints});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final barHeight = 46 + 96 * (member.pointsThisWeek / maxPoints) + (place == 1 ? 14 : 0);
    final color = place == 1 ? CC.butter : place == 2 ? const Color(0xFFCFD3DC) : const Color(0xFFE0A877);
    return Column(mainAxisSize: MainAxisSize.min, children: [
      if (place == 1)
        TweenAnimationBuilder<double>(tween: Tween(begin: 0, end: 1), duration: const Duration(milliseconds: 900), curve: Curves.elasticOut, builder: (_, t, child) => Transform.scale(scale: t, child: child), child: const Text('👑', style: TextStyle(fontSize: 30))),
      TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: 1),
        duration: Duration(milliseconds: 600 + place * 150),
        curve: Curves.elasticOut,
        builder: (_, t, child) => Transform.translate(offset: Offset(0, -20 * (1 - t)), child: child),
        child: Avatar(emoji: member.avatarEmoji, color: member.color, size: place == 1 ? 72 : 58, ring: place == 1),
      ),
      const SizedBox(height: 4),
      Text(member.firstName, maxLines: 1, overflow: TextOverflow.ellipsis, style: CC.head(size: 16, color: cs.onSurface)),
      Text('${member.pointsThisWeek} pts', style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w900, fontSize: 12.5)),
      const SizedBox(height: 6),
      TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: barHeight),
        duration: Duration(milliseconds: 700 + place * 150),
        curve: Curves.easeOutBack,
        builder: (_, h, _) => Container(
          height: h,
          margin: const EdgeInsets.symmetric(horizontal: 5),
          alignment: Alignment.topCenter,
          padding: const EdgeInsets.only(top: 8),
          decoration: BoxDecoration(color: color, borderRadius: const BorderRadius.vertical(top: Radius.circular(18))),
          child: Text('$place', style: CC.head(size: 28, color: CC.plum)),
        ),
      ),
    ]);
  }
}

// ----------------------------------------------------------------------------- add member

Future<void> showAddMemberSheet(BuildContext context) => showModalBottomSheet<void>(context: context, isScrollControlled: true, useSafeArea: true, builder: (_) => ChangeNotifierProvider(create: (c) => c.read<ViewModelFactory>().addMember(c.read<HouseholdViewModel>()), child: const _AddMemberSheet()));

class _AddMemberSheet extends StatefulWidget {
  const _AddMemberSheet();
  @override
  State<_AddMemberSheet> createState() => _AddMemberSheetState();
}

class _AddMemberSheetState extends State<_AddMemberSheet> {
  static const _emojis = ['👵', '👴', '👩', '🧔', '👧', '👦', '🧒', '🧑‍🍳', '🦸', '🐻', '🦊', '🐼', '🦁', '🐸', '🌟', '🚀'];
  static const _colors = ['#FF8A65', '#4DB6AC', '#7986CB', '#F06292', '#FFD54F', '#81C784', '#64B5F6', '#BA68C8'];
  static const _roles = ['Mum', 'Dad', 'Teen', 'Kid', 'Gran', 'Grandpa', 'Aunt', 'Uncle'];

  final _name = TextEditingController();
  final _role = TextEditingController();
  final _pin = TextEditingController();

  @override
  void dispose() {
    _name.dispose();
    _role.dispose();
    _pin.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final vm = context.read<AddMemberViewModel>();
    final nav = Navigator.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final name = _name.text.trim();
    final ok = await vm.save(name: name, role: _role.text, pin: _pin.text);
    if (!mounted || !ok) return;
    HapticFeedback.mediumImpact();
    nav.pop();
    messenger.showSnackBar(SnackBar(content: Text('$name joined the family 🎉')));
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<AddMemberViewModel>();
    final cs = Theme.of(context).colorScheme;
    final emojiSel = vm.emoji, sheetColor = vm.color, sheetAdult = vm.adult, sheetBusy = vm.busy, sheetServer = vm.serverErrors, sheetLocal = vm.error;
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(20, 0, 20, 20), children: [
        Row(children: [Avatar(emoji: emojiSel, color: sheetColor, size: 56), const SizedBox(width: 12), Text('Add a family member', style: CC.head(size: 26, color: cs.onSurface))]),
        const SizedBox(height: 14),
        TextField(controller: _name, textCapitalization: TextCapitalization.words, maxLength: 40, decoration: InputDecoration(labelText: 'Name', counterText: '', errorText: sheetServer['name'])),
        const SizedBox(height: 10),
        Wrap(spacing: 6, runSpacing: 6, children: [for (final r in _roles) ChoiceChip(label: Text(r), selected: _role.text == r, onSelected: (_) { _role.text = r; vm.pickRole(r); })]),
        const SizedBox(height: 10),
        TextField(controller: _role, maxLength: 20, onChanged: (_) => setState(() {}), decoration: InputDecoration(labelText: 'Role label', counterText: '', errorText: sheetServer['roleLabel'])),
        const SizedBox(height: 6),
        SwitchListTile(contentPadding: EdgeInsets.zero, value: sheetAdult, activeThumbColor: Colors.white, activeTrackColor: CC.coral, onChanged: vm.setAdult, title: const Text('Grown-up', style: TextStyle(fontWeight: FontWeight.w800)), subtitle: const Text('Can assign tasks to anyone and add members')),
        const SizedBox(height: 4),
        Text('Pick an avatar', style: CC.head(size: 18, color: cs.onSurface)),
        const SizedBox(height: 8),
        Wrap(spacing: 8, runSpacing: 8, children: [for (final (i, e) in _emojis.indexed) PressScale(label: 'Avatar ${i + 1}', selected: emojiSel == e, onTap: () => vm.setEmoji(e), child: Container(width: 46, height: 46, alignment: Alignment.center, decoration: BoxDecoration(color: emojiSel == e ? CC.coral.withValues(alpha: .25) : cs.surfaceContainerHigh, borderRadius: BorderRadius.circular(16), border: Border.all(color: emojiSel == e ? CC.coral : Colors.transparent, width: 2.5)), child: Text(e, style: const TextStyle(fontSize: 24))))]),
        const SizedBox(height: 12),
        Wrap(spacing: 10, runSpacing: 8, children: [for (final (i, c) in _colors.indexed) PressScale(label: 'Colour ${i + 1}', selected: sheetColor == c, onTap: () => vm.setColor(c), child: Container(width: 38, height: 38, decoration: BoxDecoration(color: CC.hex(c), shape: BoxShape.circle, border: Border.all(color: sheetColor == c ? cs.onSurface : Colors.transparent, width: 3)), child: sheetColor == c ? const Icon(Icons.check, color: Colors.white, size: 20) : null))]),
        const SizedBox(height: 14),
        TextField(controller: _pin, keyboardType: TextInputType.number, maxLength: 4, obscureText: true, inputFormatters: [FilteringTextInputFormatter.digitsOnly], decoration: InputDecoration(labelText: '4-digit PIN', prefixIcon: const Icon(Icons.pin_outlined), counterText: '', errorText: sheetServer['pin'])),
        if (sheetLocal != null) Padding(padding: const EdgeInsets.only(top: 6), child: Text(sheetLocal, style: const TextStyle(color: CC.alarm, fontWeight: FontWeight.w800))),
        const SizedBox(height: 14),
        FilledButton(onPressed: sheetBusy ? null : _save, child: sheetBusy ? const SizedBox(width: 26, height: 26, child: CircularProgressIndicator(strokeWidth: 3, color: Colors.white)) : const Text('Add to the family')),
      ]),
    );
  }
}
