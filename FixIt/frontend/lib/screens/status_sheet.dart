import '../widgets/press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/repair_request.dart';
import '../utils/app_theme.dart';
import '../utils/constants.dart';
import '../viewmodels/requests_viewmodel.dart';
import '../viewmodels/status_update_viewmodel.dart';
import '../widgets/common.dart';

/// Technician's "update status" sheet. All four statuses are shown. The ones the state machine allows from the current
/// status are normal; the others carry a lock. Locked options are STILL selectable on purpose: sending one makes the
/// backend refuse it (HTTP 400) and the sheet shows the server's own message, which demonstrates that the rule is enforced
/// by the API and not just hidden by the UI. The legal moves come from the backend (`allowedNext`), never hard-coded here.
Future<void> showStatusSheet(BuildContext context, RepairRequest r) => showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (_) => ChangeNotifierProvider(
        create: (c) => StatusUpdateViewModel(c.read<RequestsViewModel>(), r),
        child: _StatusSheet(request: r),
      ),
    );

class _StatusSheet extends StatefulWidget {
  final RepairRequest request;
  const _StatusSheet({required this.request});
  @override
  State<_StatusSheet> createState() => _StatusSheetState();
}

class _StatusSheetState extends State<_StatusSheet> {
  final _note = TextEditingController();

  @override
  void dispose() {
    _note.dispose();
    super.dispose();
  }

  Future<void> _apply() async {
    final vm = context.read<StatusUpdateViewModel>();
    final target = vm.selected;
    if (target == null) return;
    final nav = Navigator.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final note = _note.text.trim();
    final ok = await vm.apply(note.isEmpty ? '' : note);
    if (!mounted) return;
    if (ok) {
      HapticFeedback.heavyImpact();
      nav.pop();
      messenger.showSnackBar(SnackBar(content: Text('${widget.request.code} is now ${statusLabel(target)}')));
    } else {
      HapticFeedback.vibrate(); // the view model holds the server's refusal in rejection
    }
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final r = widget.request;
    final vm = context.watch<StatusUpdateViewModel>();
    final allowed = vm.allowed;
    final legal = vm.selectedIsLegal;
    final selected = vm.selected, busy = vm.busy, rejection = vm.rejection;

    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(20, 0, 20, 20), children: [
        Row(children: [
          Text('UPDATE STATUS', style: FX.head(size: 32, color: cs.onSurface)),
          const Spacer(),
          Text(r.code, style: FX.mono(size: 13, color: cs.onSurfaceVariant)),
        ]),
        const SizedBox(height: 4),
        Row(children: [
          Text('NOW', style: FX.mono(size: 11, color: cs.onSurfaceVariant, spacing: 1.4)),
          const SizedBox(width: 8),
          StatusChip(r.status),
          const SizedBox(width: 10),
          Expanded(child: Text(allowed.isEmpty ? 'final' : 'can move to ${allowed.map(statusLabel).join(' or ')}', style: TextStyle(color: cs.onSurfaceVariant, fontSize: 13))),
        ]),
        const SizedBox(height: 14),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 10,
          crossAxisSpacing: 10,
          childAspectRatio: 2.3,
          children: [
            for (final s in statuses)
              _Option(
                status: s,
                current: s == r.status,
                locked: vm.isLocked(s),
                selected: selected == s,
                onTap: s == r.status ? null : () { HapticFeedback.selectionClick(); vm.select(s); },
              ),
          ],
        ),
        if (selected != null && !legal) ...[
          const SizedBox(height: 10),
          Row(children: [
            const Icon(Icons.lock_outline, size: 16, color: FX.medium),
            const SizedBox(width: 6),
            Expanded(child: Text('Not an allowed move from ${statusLabel(r.status)}. Sending it will be refused by the server.', style: const TextStyle(color: FX.medium, fontWeight: FontWeight.w700, fontSize: 12.5))),
          ]),
        ],
        const SizedBox(height: 14),
        TextField(
          controller: _note,
          maxLength: 500,
          minLines: 2,
          maxLines: 4,
          textCapitalization: TextCapitalization.sentences,
          decoration: const InputDecoration(labelText: 'Work note (optional)', hintText: 'What did you find or do?', alignLabelWithHint: true, prefixIcon: Padding(padding: EdgeInsets.only(bottom: 36), child: Icon(Icons.edit_note))),
        ),
        if (rejection != null)
          Container(
            margin: const EdgeInsets.only(top: 4, bottom: 8),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: FX.high.withValues(alpha: .15), borderRadius: BorderRadius.circular(12), border: Border.all(color: FX.high, width: 1.5)),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Icon(Icons.block, color: FX.high, size: 20),
              const SizedBox(width: 10),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('REFUSED BY SERVER', style: FX.mono(size: 10.5, color: FX.high, spacing: 1.2)),
                const SizedBox(height: 2),
                Text(rejection, style: const TextStyle(fontWeight: FontWeight.w700, height: 1.3)),
              ])),
            ]),
          ),
        const SizedBox(height: 8),
        FilledButton(
          onPressed: busy || selected == null ? null : _apply,
          child: busy ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 3, color: FX.graphite)) : Text(selected == null ? 'NO FURTHER CHANGES' : 'MOVE TO ${statusLabel(selected)}'),
        ),
      ]),
    );
  }
}

class _Option extends StatelessWidget {
  final String status;
  final bool current, locked, selected;
  final VoidCallback? onTap;
  const _Option({required this.status, required this.current, required this.locked, required this.selected, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final c = statusColor(status);
    final active = selected && !current;
    return PressScale(
      selected: selected,
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(
          color: active ? c : current ? c.withValues(alpha: .18) : Colors.transparent,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: current ? c : active ? c : locked ? cs.outlineVariant : c.withValues(alpha: .7), width: active ? 2.5 : 1.8),
        ),
        child: Row(children: [
          Icon(locked ? Icons.lock_outline : statusIcon(status), color: active ? Colors.white : locked ? cs.outline : c, size: 24),
          const SizedBox(width: 8),
          Expanded(
            child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(statusLabel(status), maxLines: 1, overflow: TextOverflow.ellipsis, style: FX.head(size: 20, color: active ? Colors.white : locked ? cs.outline : cs.onSurface, spacing: .6)),
              if (current) Text('CURRENT', style: FX.mono(size: 9, color: c, spacing: 1)),
            ]),
          ),
          if (active) const Icon(Icons.check_circle, color: Colors.white, size: 20),
        ]),
      ),
    );
  }
}
