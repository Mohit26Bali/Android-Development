import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../models/pantry_draft.dart';
import '../models/pantry_item.dart';
import '../utils/constants.dart';
import '../viewmodels/view_model_factory.dart';
import '../viewmodels/item_form_viewmodel.dart';
import '../viewmodels/pantry_viewmodel.dart';
import '../widgets/common.dart';

/// Opens the add/edit form as a draggable bottom sheet. Pass [existing] to edit,
/// or [prefill] to start an "add" with values (used by "move to pantry" from the shopping list).
/// Resolves to true when saved.
Future<bool?> showItemForm(BuildContext context, {PantryItem? existing, PantryDraft? prefill}) {
  return showModalBottomSheet<bool>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    useSafeArea: true,
    // Each sheet gets its OWN short-lived view model (form state is not shared with anything else).
    builder: (sheetContext) => ChangeNotifierProvider(
      create: (_) => context.read<ViewModelFactory>().itemForm(context.read<PantryViewModel>(), existing: existing, prefill: prefill),
      child: const _ItemForm(),
    ),
  );
}

class _ItemForm extends StatefulWidget {
  const _ItemForm();
  @override
  State<_ItemForm> createState() => _ItemFormState();
}

class _ItemFormState extends State<_ItemForm> {
  // Text controllers are UI state; their values are handed to the view model on save.
  late final _name = TextEditingController(text: context.read<ItemFormViewModel>().initialName);
  late final _qty = TextEditingController(text: context.read<ItemFormViewModel>().initialQuantityText);
  late final _min = TextEditingController(text: context.read<ItemFormViewModel>().initialMinimumText);

  @override
  void dispose() {
    _name.dispose();
    _qty.dispose();
    _min.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final vm = context.read<ItemFormViewModel>();
    final messenger = ScaffoldMessenger.of(context);
    final nav = Navigator.of(context);
    final name = _name.text.trim();
    final outcome = await vm.save(name: _name.text, quantityText: _qty.text, minimumText: _min.text);
    if (outcome.ok) {
      HapticFeedback.mediumImpact();
      nav.pop(true);
      messenger.showSnackBar(SnackBar(content: Text(vm.isEditing ? 'Item updated' : '$name added to pantry')));
    } else {
      HapticFeedback.heavyImpact();
      if (outcome.message != null) messenger.showSnackBar(SnackBar(content: Text(outcome.message!)));
    }
  }

  Future<void> _pickDate(ItemFormViewModel vm) async {
    final now = DateTime.now();
    final d = await showDatePicker(
      context: context,
      initialDate: vm.expiryDate ?? now,
      firstDate: DateTime(now.year - 1), // past dates allowed on purpose, to demo expired items
      lastDate: DateTime(now.year + 10),
    );
    if (d != null) vm.setExpiry(d);
  }

  Widget _quick(ItemFormViewModel vm, String label, int? days) =>
      ChoiceChip(label: Text(label), selected: vm.isQuickSelected(days), onSelected: (_) => vm.setExpiry(ItemFormViewModel.quickDate(days)));

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<ItemFormViewModel>();
    final tt = Theme.of(context).textTheme;
    return Padding(
      // Lifts the sheet above the keyboard.
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: ListView(padding: const EdgeInsets.fromLTRB(20, 0, 20, 24), shrinkWrap: true, children: [
        Text(vm.isEditing ? 'Edit item' : 'Add to pantry', style: tt.headlineSmall?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 16),
        TextField(
          controller: _name,
          textCapitalization: TextCapitalization.sentences,
          decoration: InputDecoration(labelText: 'Name', prefixIcon: const Icon(Icons.edit_outlined), errorText: vm.errorFor('name')),
        ),
        const SizedBox(height: 16),
        Text('Category', style: tt.labelLarge),
        const SizedBox(height: 8),
        Wrap(spacing: 8, children: [
          for (final c in categories)
            ChoiceChip(
              avatar: Icon(categoryIcon(c), size: 18),
              label: Text(c),
              selected: vm.category == c,
              onSelected: (_) => vm.setCategory(c),
            ),
        ]),
        const SizedBox(height: 16),
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(
            child: TextField(
              controller: _qty,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              decoration: InputDecoration(labelText: 'Quantity', errorText: vm.errorFor('quantity')),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: DropdownButtonFormField<String>(
              initialValue: units.contains(vm.unit) ? vm.unit : 'pcs',
              decoration: InputDecoration(labelText: 'Unit', errorText: vm.errorFor('unit')),
              items: [for (final u in units) DropdownMenuItem(value: u, child: Text(u))],
              onChanged: (u) => vm.setUnit(u!),
            ),
          ),
        ]),
        const SizedBox(height: 16),
        Text('Expiry date', style: tt.labelLarge),
        const SizedBox(height: 8),
        Wrap(spacing: 8, children: [
          _quick(vm, 'None', null),
          _quick(vm, '3 days', 3),
          _quick(vm, '1 week', 7),
          _quick(vm, '1 month', 30),
          ActionChip(
            avatar: const Icon(Icons.calendar_month, size: 18),
            label: Text(vm.expiryDate == null ? 'Pick date' : DateFormat('d MMM yyyy').format(vm.expiryDate!)),
            onPressed: () => _pickDate(vm),
          ),
        ]),
        if (vm.errorFor('expiryDate') != null)
          Padding(padding: const EdgeInsets.only(top: 6), child: Text(vm.errorFor('expiryDate')!, style: TextStyle(color: Theme.of(context).colorScheme.error))),
        const SizedBox(height: 16),
        TextField(
          controller: _min,
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          decoration: InputDecoration(
            labelText: 'Low-stock alert at (optional)',
            helperText: 'We flag the item when quantity drops to this level',
            prefixIcon: const Icon(Icons.notifications_active_outlined),
            errorText: vm.errorFor('minimumQuantity'),
          ),
        ),
        const SizedBox(height: 24),
        FilledButton.icon(
          onPressed: vm.saving ? null : _save,
          style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(54)),
          icon: vm.saving ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.check),
          label: Text(vm.isEditing ? 'Save changes' : 'Add item'),
        ),
      ]),
    );
  }
}
