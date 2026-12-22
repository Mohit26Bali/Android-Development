import '../widgets/press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/repair_request.dart';
import '../utils/app_theme.dart';
import '../utils/constants.dart';
import '../utils/format.dart';
import '../viewmodels/view_model_factory.dart';
import '../viewmodels/create_request_viewmodel.dart';
import '../viewmodels/requests_viewmodel.dart';
import '../widgets/common.dart';
import 'request_details_screen.dart';

/// "Report a problem" as a 4-step wizard (residents only):
///  1 WHAT  - pick a category from photo tiles
///  2 WHERE - title, description, room
///  3 HOW URGENT - priority cards (each states its fix-by target) + optional preferred visit date
///  4 REVIEW - a preview of the work order, then submit
/// Each step is validated before moving on. If the backend rejects something, the wizard jumps to the step that owns the field.
class CreateRequestScreen extends StatelessWidget {
  const CreateRequestScreen({super.key});

  /// The wizard owns a short-lived view model (step, choices, validation, submit). The typed text stays in the controllers below.
  @override
  Widget build(BuildContext context) => ChangeNotifierProvider(
        create: (c) => c.read<ViewModelFactory>().createRequest(c.read<RequestsViewModel>()),
        child: const _Wizard(),
      );
}

class _Wizard extends StatefulWidget {
  const _Wizard();
  @override
  State<_Wizard> createState() => _WizardState();
}

class _WizardState extends State<_Wizard> {
  final _pages = PageController();
  final _title = TextEditingController();
  final _desc = TextEditingController();
  final _otherRoom = TextEditingController();

  // Read-through to the view model (the build method watches it, so the screen rebuilds when these change).
  CreateRequestViewModel get _vm => context.read<CreateRequestViewModel>();
  int get _step => _vm.step;
  String? get _category => _vm.category;
  String? get _room => _vm.room;
  String get _priority => _vm.priority;
  DateTime? get _visit => _vm.visitDate;
  bool get _submitting => _vm.submitting;
  String? get _stepError => _vm.stepError;
  Map<String, String> get _server => _vm.serverErrors;
  String get _location => _vm.location(_otherRoom.text);

  @override
  void dispose() {
    _pages.dispose();
    _title.dispose();
    _desc.dispose();
    _otherRoom.dispose();
    super.dispose();
  }

  /// Moves the page view to the step the view model is on.
  void _showStep() {
    FocusScope.of(context).unfocus();
    _pages.animateToPage(_vm.step, duration: const Duration(milliseconds: 380), curve: Curves.easeOutCubic);
  }

  void _go(int step) {
    _vm.goTo(step);
    _showStep();
  }

  void _next() {
    if (!_vm.next(title: _title.text, description: _desc.text, otherRoom: _otherRoom.text)) {
      HapticFeedback.heavyImpact();
      return;
    }
    HapticFeedback.selectionClick();
    _showStep();
  }

  Future<void> _submit() async {
    final messenger = ScaffoldMessenger.of(context);
    final vm = _vm;
    final message = await vm.submit(title: _title.text.trim(), description: _desc.text.trim(), otherRoom: _otherRoom.text);
    if (!mounted) return;
    if (vm.created != null) {
      HapticFeedback.heavyImpact();
    } else if (message != null) {
      messenger.showSnackBar(SnackBar(content: Text(message)));
    } else {
      _showStep(); // a field was rejected: the view model moved to the step that owns it
    }
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final d = await showDatePicker(context: context, initialDate: _visit ?? now.add(const Duration(days: 1)), firstDate: now, lastDate: now.add(const Duration(days: 60)));
    if (d != null) _vm.setVisitDate(d);
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<CreateRequestViewModel>(); // rebuild whenever the wizard state changes
    if (vm.created != null) return _Success(request: vm.created!);
    final cs = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(leading: IconButton(tooltip: 'Close', icon: const Icon(Icons.close), onPressed: () => Navigator.pop(context)), title: const Text('REPORT A PROBLEM')),
      body: Column(children: [
        // Progress: four hazard segments that fill as you go.
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 0),
          child: Column(children: [
            Row(children: [
              for (var i = 0; i < 4; i++)
                Expanded(
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 350),
                    height: 8,
                    margin: EdgeInsets.only(right: i < 3 ? 6 : 0),
                    decoration: BoxDecoration(color: i <= _step ? FX.hazard : cs.outlineVariant, borderRadius: BorderRadius.circular(4)),
                  ),
                ),
            ]),
            const SizedBox(height: 8),
            Row(children: [
              Text('STEP ${_step + 1} OF 4', style: FX.mono(size: 11, color: cs.onSurfaceVariant, spacing: 1.5)),
              const Spacer(),
              Text(['WHAT', 'DETAILS', 'URGENCY', 'REVIEW'][_step], style: FX.mono(size: 11, color: cs.onSurface, spacing: 1.5)),
            ]),
          ]),
        ),
        Expanded(
          child: PageView(controller: _pages, physics: const NeverScrollableScrollPhysics(), children: [
            _stepWhat(cs),
            _stepDetails(cs),
            _stepUrgency(cs),
            _stepReview(cs),
          ]),
        ),
        if (_stepError != null)
          Container(
            width: double.infinity,
            margin: const EdgeInsets.fromLTRB(20, 0, 20, 8),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: FX.high.withValues(alpha: .15), borderRadius: BorderRadius.circular(12), border: Border.all(color: FX.high)),
            child: Row(children: [const Icon(Icons.error_outline, color: FX.high, size: 20), const SizedBox(width: 8), Expanded(child: Text(_stepError!, style: const TextStyle(fontWeight: FontWeight.w700)))]),
          ),
        SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 14),
            child: Row(children: [
              if (_step > 0) ...[
                Expanded(flex: 2, child: OutlinedButton(onPressed: _submitting ? null : () => _go(_step - 1), child: const Text('BACK'))),
                const SizedBox(width: 12),
              ],
              Expanded(
                flex: 3,
                child: FilledButton(
                  onPressed: _submitting ? null : (_step == 3 ? _submit : _next),
                  child: _submitting ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 3, color: FX.graphite)) : Text(_step == 3 ? 'SUBMIT REQUEST' : 'CONTINUE'),
                ),
              ),
            ]),
          ),
        ),
      ]),
    );
  }

  // ------------------------------------------------------------- step 1
  Widget _stepWhat(ColorScheme cs) => ListView(padding: const EdgeInsets.fromLTRB(20, 18, 20, 20), children: [
        Text("WHAT'S BROKEN?", style: FX.head(size: 38, color: cs.onSurface)),
        const SizedBox(height: 4),
        Text('Pick the closest match. You can describe it in detail next.', style: TextStyle(color: cs.onSurfaceVariant)),
        const SizedBox(height: 16),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 12,
          crossAxisSpacing: 12,
          childAspectRatio: 1.25,
          children: [
            for (final c in categories)
              _CategoryTile(
                name: c,
                selected: _category == c,
                onTap: () { HapticFeedback.selectionClick(); _vm.setCategory(c); },
              ),
          ],
        ),
      ]);

  // ------------------------------------------------------------- step 2
  Widget _stepDetails(ColorScheme cs) => ListView(padding: const EdgeInsets.fromLTRB(20, 18, 20, 20), children: [
        Text('TELL US MORE', style: FX.head(size: 38, color: cs.onSurface)),
        const SizedBox(height: 14),
        TextField(
          controller: _title,
          maxLength: 100,
          textCapitalization: TextCapitalization.sentences,
          onChanged: (_) => _vm.clearStepError(),
          decoration: InputDecoration(labelText: 'Short title', hintText: 'e.g. Kitchen tap is leaking', prefixIcon: const Icon(Icons.title), errorText: _server['title']),
        ),
        const SizedBox(height: 8),
        TextField(
          controller: _desc,
          maxLength: 1000,
          minLines: 4,
          maxLines: 7,
          textCapitalization: TextCapitalization.sentences,
          onChanged: (_) => _vm.clearStepError(),
          decoration: InputDecoration(labelText: 'What is happening?', alignLabelWithHint: true, hintText: 'When did it start? How bad is it?', prefixIcon: const Padding(padding: EdgeInsets.only(bottom: 70), child: Icon(Icons.notes)), errorText: _server['description']),
        ),
        const SizedBox(height: 8),
        Text('WHICH ROOM?', style: FX.mono(size: 11, color: cs.onSurfaceVariant, spacing: 1.6)),
        const SizedBox(height: 8),
        Wrap(spacing: 8, runSpacing: 8, children: [
          for (final room in rooms)
            PressScale(
              onTap: () { HapticFeedback.selectionClick(); _vm.setRoom(room); },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 180),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
                decoration: BoxDecoration(color: _room == room ? FX.hazard : Colors.transparent, borderRadius: BorderRadius.circular(12), border: Border.all(color: _room == room ? FX.hazard : cs.outlineVariant, width: 1.8)),
                child: Text(room.toUpperCase(), style: FX.head(size: 17, color: _room == room ? FX.graphite : cs.onSurface, spacing: .6)),
              ),
            ),
        ]),
        if (_room == 'Other') ...[
          const SizedBox(height: 12),
          TextField(controller: _otherRoom, maxLength: 80, textCapitalization: TextCapitalization.sentences, onChanged: (_) => _vm.clearStepError(), decoration: InputDecoration(labelText: 'Where exactly?', prefixIcon: const Icon(Icons.place_outlined), errorText: _server['location'])),
        ],
      ]);

  // ------------------------------------------------------------- step 3
  Widget _stepUrgency(ColorScheme cs) => ListView(padding: const EdgeInsets.fromLTRB(20, 18, 20, 20), children: [
        Text('HOW URGENT?', style: FX.head(size: 38, color: cs.onSurface)),
        const SizedBox(height: 4),
        Text('Priority sets how fast the team aims to fix it.', style: TextStyle(color: cs.onSurfaceVariant)),
        const SizedBox(height: 14),
        for (final (p, title, sub) in [
          ('HIGH', 'URGENT', 'Safety risk, flooding, no power or a major inconvenience'),
          ('MEDIUM', 'NEEDS ATTENTION', 'Something is not working properly'),
          ('LOW', 'CAN WAIT', 'Minor or cosmetic'),
        ])
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: _PriorityCard(priority: p, title: title, subtitle: sub, target: slaText[p]!, selected: _priority == p, onTap: () { HapticFeedback.selectionClick(); _vm.setPriority(p); }),
          ),
        const SizedBox(height: 10),
        Text('PREFERRED VISIT (OPTIONAL)', style: FX.mono(size: 11, color: cs.onSurfaceVariant, spacing: 1.6)),
        const SizedBox(height: 8),
        Wrap(spacing: 8, runSpacing: 8, children: [
          _DateChip('NO PREFERENCE', _visit == null, () => _vm.setVisitDate(null)),
          _DateChip('TOMORROW', _vm.isVisitQuick(1), () => _vm.quickVisit(1)),
          _DateChip('IN 3 DAYS', _vm.isVisitQuick(3), () => _vm.quickVisit(3)),
          _DateChip(_visit == null || _vm.isVisitQuick(1) || _vm.isVisitQuick(3) ? 'PICK A DATE' : fmtDate(_visit!).toUpperCase(), false, _pickDate, icon: Icons.calendar_month),
        ]),
        if (_server['preferredVisitDate'] != null) Padding(padding: const EdgeInsets.only(top: 8), child: Text(_server['preferredVisitDate']!, style: const TextStyle(color: FX.high, fontWeight: FontWeight.w700))),
      ]);

  // ------------------------------------------------------------- step 4
  Widget _stepReview(ColorScheme cs) => ListView(padding: const EdgeInsets.fromLTRB(20, 18, 20, 20), children: [
        Text('REVIEW', style: FX.head(size: 38, color: cs.onSurface)),
        const SizedBox(height: 4),
        Text('Check everything, then send it to the maintenance team.', style: TextStyle(color: cs.onSurfaceVariant)),
        const SizedBox(height: 14),
        if (_category != null)
          Card(
            clipBehavior: Clip.antiAlias,
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              SizedBox(
                height: 120,
                child: Stack(fit: StackFit.expand, children: [
                  Image.asset('assets/images/categories/${categorySlug(_category!)}.jpg', fit: BoxFit.cover, cacheWidth: 800),
                  const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x00000000), Color(0xDD16181C)]))),
                  Positioned(left: 14, bottom: 10, child: Row(children: [Icon(categoryIcon(_category!), color: FX.hazard, size: 22), const SizedBox(width: 6), Text(_category!.toUpperCase(), style: FX.head(size: 24, color: Colors.white))])),
                  const Positioned(top: 0, left: 0, right: 0, child: HazardStripe(height: 8)),
                ]),
              ),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(_title.text.trim(), style: FX.head(size: 26, color: cs.onSurface, spacing: .2)),
                  const SizedBox(height: 6),
                  Text(_desc.text.trim(), style: TextStyle(color: cs.onSurfaceVariant, height: 1.4)),
                  const SizedBox(height: 14),
                  _ReviewRow(icon: Icons.place_outlined, label: 'ROOM', value: _location, onEdit: () => _go(1)),
                  _ReviewRow(icon: Icons.flag_outlined, label: 'PRIORITY', valueWidget: PriorityTag(_priority), value: '', onEdit: () => _go(2)),
                  _ReviewRow(icon: Icons.timer_outlined, label: 'TARGET', value: slaText[_priority]!, onEdit: () => _go(2)),
                  _ReviewRow(icon: Icons.event_outlined, label: 'VISIT', value: _visit == null ? 'No preference' : fmtDate(_visit!), onEdit: () => _go(2)),
                ]),
              ),
            ]),
          ),
      ]);
}

class _CategoryTile extends StatelessWidget {
  final String name;
  final bool selected;
  final VoidCallback onTap;
  const _CategoryTile({required this.name, required this.selected, required this.onTap});
  @override
  Widget build(BuildContext context) => AnimatedScale(
        scale: selected ? 1.03 : 1,
        duration: const Duration(milliseconds: 180),
        curve: Curves.easeOutBack,
        child: PressScale(
          selected: selected,
          onTap: onTap,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 200),
            decoration: BoxDecoration(borderRadius: BorderRadius.circular(18), border: Border.all(color: selected ? FX.hazard : Colors.transparent, width: 4)),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(14),
              child: Stack(fit: StackFit.expand, children: [
                Image.asset('assets/images/categories/${categorySlug(name)}.jpg', fit: BoxFit.cover, cacheWidth: 500),
                DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [FX.graphite.withValues(alpha: selected ? .25 : .45), FX.graphite.withValues(alpha: .9)]))),
                Positioned(top: 10, left: 10, child: Icon(categoryIcon(name), color: FX.hazard, size: 26)),
                if (selected) Positioned(top: 8, right: 8, child: Container(padding: const EdgeInsets.all(3), decoration: const BoxDecoration(color: FX.hazard, shape: BoxShape.circle), child: const Icon(Icons.check, size: 18, color: FX.graphite))),
                Positioned(left: 12, right: 8, bottom: 9, child: Text(name.toUpperCase(), maxLines: 1, overflow: TextOverflow.ellipsis, style: FX.head(size: 22, color: Colors.white))),
              ]),
            ),
          ),
        ),
      );
}

class _PriorityCard extends StatelessWidget {
  final String priority, title, subtitle, target;
  final bool selected;
  final VoidCallback onTap;
  const _PriorityCard({required this.priority, required this.title, required this.subtitle, required this.target, required this.selected, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final c = priorityColor(priority);
    return PressScale(
      selected: selected,
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: selected ? c.withValues(alpha: .16) : cs.surfaceContainerLow,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: selected ? c : cs.outlineVariant, width: selected ? 2.5 : 1.5),
        ),
        child: Row(children: [
          Container(width: 46, height: 46, decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(12)), child: Icon(priority == 'HIGH' ? Icons.keyboard_double_arrow_up : priority == 'MEDIUM' ? Icons.keyboard_arrow_up : Icons.keyboard_arrow_down, color: Colors.white, size: 30)),
          const SizedBox(width: 14),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(title, style: FX.head(size: 24, color: cs.onSurface)),
              Text(subtitle, style: TextStyle(color: cs.onSurfaceVariant, fontSize: 13, height: 1.3)),
              const SizedBox(height: 4),
              Text(target.toUpperCase(), style: FX.mono(size: 10.5, color: c, spacing: .6)),
            ]),
          ),
          Icon(selected ? Icons.radio_button_checked : Icons.radio_button_off, color: selected ? c : cs.outline),
        ]),
      ),
    );
  }
}

class _DateChip extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;
  final IconData? icon;
  const _DateChip(this.label, this.selected, this.onTap, {this.icon});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return PressScale(
      selected: selected,
      onTap: () { HapticFeedback.selectionClick(); onTap(); },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
        decoration: BoxDecoration(color: selected ? FX.hazard : Colors.transparent, borderRadius: BorderRadius.circular(12), border: Border.all(color: selected ? FX.hazard : cs.outlineVariant, width: 1.8)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          if (icon != null) ...[Icon(icon, size: 17, color: cs.onSurface), const SizedBox(width: 5)],
          Text(label, style: FX.head(size: 16, color: selected ? FX.graphite : cs.onSurface, spacing: .6)),
        ]),
      ),
    );
  }
}

class _ReviewRow extends StatelessWidget {
  final IconData icon;
  final String label, value;
  final Widget? valueWidget;
  final VoidCallback onEdit;
  const _ReviewRow({required this.icon, required this.label, required this.value, required this.onEdit, this.valueWidget});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return InkWell(
      onTap: onEdit,
      borderRadius: BorderRadius.circular(10),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(children: [
          Icon(icon, size: 20, color: cs.onSurfaceVariant),
          const SizedBox(width: 10),
          Text(label, style: FX.mono(size: 11, color: cs.onSurfaceVariant, spacing: 1.2)),
          const Spacer(),
          valueWidget ?? Text(value, style: const TextStyle(fontWeight: FontWeight.w800)),
          const SizedBox(width: 6),
          Icon(Icons.edit_outlined, size: 16, color: cs.outline),
        ]),
      ),
    );
  }
}

/// Shown after the backend accepts the request: a hazard-framed confirmation with the new FX- code.
class _Success extends StatelessWidget {
  final RepairRequest request;
  const _Success({required this.request});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            TweenAnimationBuilder<double>(
              tween: Tween(begin: 0, end: 1),
              duration: const Duration(milliseconds: 800),
              curve: Curves.elasticOut,
              builder: (_, t, child) => Transform.scale(scale: .3 + .7 * t, child: child),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(28),
                child: Container(
                  width: 150, height: 150,
                  color: FX.resolved.withValues(alpha: .14),
                  child: Column(children: [
                    const HazardStripe(height: 14, animate: true),
                    const Expanded(child: Center(child: Icon(Icons.check_circle, size: 80, color: FX.resolved))),
                    const HazardStripe(height: 14, animate: true),
                  ]),
                ),
              ),
            ),
            const SizedBox(height: 24),
            Text('REPORTED', style: FX.head(size: 56, color: cs.onSurface, spacing: 2)),
            const SizedBox(height: 4),
            Container(padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6), decoration: BoxDecoration(color: FX.graphite, borderRadius: BorderRadius.circular(10)), child: Text(request.code, style: FX.mono(size: 20, color: FX.hazard, spacing: 2))),
            const SizedBox(height: 14),
            Text('The maintenance team has been notified.\nTarget: ${fmtSla(request.slaDueAt).replaceFirst('Due in', 'fixed within')}.', textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant, height: 1.45, fontSize: 15)),
            const SizedBox(height: 30),
            FilledButton.icon(
              onPressed: () => Navigator.pushReplacement(context, MaterialPageRoute(builder: (_) => RequestDetailsScreen(requestId: request.id))),
              icon: const Icon(Icons.open_in_new),
              label: const Text('TRACK THIS REQUEST'),
            ),
            TextButton(onPressed: () => Navigator.pop(context), child: const Text('Back to home')),
          ]),
        ),
      ),
    );
  }
}
