import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/pantry_draft.dart';
import '../models/shopping_item.dart';
import '../utils/constants.dart';
import '../utils/format.dart';
import '../viewmodels/shopping_viewmodel.dart';
import '../widgets/common.dart';
import '../widgets/fx.dart';
import 'item_form.dart';

/// Shopping list: quick-add row, restock suggestions from low-stock items, tick to buy, swipe to remove.
/// Validation, ticking (optimistic), removing and the "restock" suggestions are all in [ShoppingViewModel]; the screen draws them.
class ShoppingScreen extends StatefulWidget {
  const ShoppingScreen({super.key});
  @override
  State<ShoppingScreen> createState() => _ShoppingScreenState();
}

class _ShoppingScreenState extends State<ShoppingScreen> {
  // Typed text is UI state; the view model receives it on add.
  final _name = TextEditingController();
  final _qty = TextEditingController(text: '1');
  String _unit = 'pcs';
  Map<String, String> _errors = {};

  @override
  void dispose() {
    _name.dispose();
    _qty.dispose();
    super.dispose();
  }

  void _toast(String? message) {
    if (message != null && mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> _add() async {
    final vm = context.read<ShoppingViewModel>();
    final outcome = await vm.addEntry(name: _name.text, quantityText: _qty.text, unit: _unit);
    if (!mounted) return;
    setState(() => _errors = outcome.errors);
    if (!outcome.ok) {
      HapticFeedback.heavyImpact();
      _toast(outcome.message);
      return;
    }
    HapticFeedback.lightImpact();
    _name.clear();
    FocusScope.of(context).unfocus();
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<ShoppingViewModel>();
    final tt = Theme.of(context).textTheme;
    final toBuy = vm.toBuy;
    final bought = vm.bought;
    final suggestions = vm.suggestions;

    return RefreshIndicator(
      onRefresh: () => vm.load(silent: true),
      child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 40), children: [
        // Photo banner with a live progress readout (bought / total).
        ClipRRect(
          borderRadius: BorderRadius.circular(24),
          child: SizedBox(
            height: 120,
            child: Stack(fit: StackFit.expand, children: [
              Image.asset('assets/images/shopping.jpg', fit: BoxFit.cover, cacheWidth: 900),
              const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.centerLeft, end: Alignment.centerRight, colors: [Color(0xCC000000), Color(0x22000000)]))),
              Padding(
                padding: const EdgeInsets.all(18),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.end, children: [
                  Text('Shopping list', style: tt.headlineSmall?.copyWith(fontWeight: FontWeight.w800, color: Colors.white)),
                  const SizedBox(height: 8),
                  TweenAnimationBuilder<double>(
                    tween: Tween(begin: 0, end: vm.items.isEmpty ? 0 : bought.length / vm.items.length),
                    duration: const Duration(milliseconds: 500),
                    builder: (_, v, _) => ClipRRect(borderRadius: BorderRadius.circular(6), child: LinearProgressIndicator(value: v, minHeight: 6, backgroundColor: Colors.white24)),
                  ),
                  const SizedBox(height: 4),
                  Text('${bought.length} of ${vm.items.length} in the basket', style: const TextStyle(color: Colors.white70, fontSize: 12)),
                ]),
              ),
            ]),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Expanded(
                flex: 4,
                child: TextField(
                  controller: _name,
                  textCapitalization: TextCapitalization.sentences,
                  onSubmitted: (_) => _add(),
                  decoration: InputDecoration(hintText: 'Add an item…', errorText: _errors['name']),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                flex: 2,
                child: TextField(controller: _qty, keyboardType: const TextInputType.numberWithOptions(decimal: true), decoration: InputDecoration(errorText: _errors['quantity'])),
              ),
              const SizedBox(width: 4),
              DropdownButton<String>(
                value: _unit,
                underline: const SizedBox(),
                items: [for (final u in units) DropdownMenuItem(value: u, child: Text(u))],
                onChanged: (u) => setState(() => _unit = u!),
              ),
              IconButton.filled(onPressed: _add, icon: const Icon(Icons.add)),
            ]),
          ),
        ),
        if (suggestions.isNotEmpty) ...[
          const SizedBox(height: 16),
          Text('Running low, tap to add', style: tt.labelLarge),
          const SizedBox(height: 8),
          Wrap(spacing: 8, children: [
            for (final p in suggestions)
              ActionChip(
                avatar: const Icon(Icons.add, size: 18),
                label: Text(p.name),
                onPressed: () async {
                  HapticFeedback.lightImpact();
                  _toast((await vm.addDirect(p.name, 1, p.unit)).message);
                },
              ),
          ]),
        ],
        const SizedBox(height: 20),
        if (vm.items.isEmpty)
          const SizedBox(height: 320, child: EmptyView(icon: Icons.shopping_cart_outlined, title: 'Nothing to buy', subtitle: 'Add items above, or tap a low-stock suggestion.')),
        if (toBuy.isNotEmpty) ...[
          Text('To buy · ${toBuy.length}', style: tt.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          for (final s in toBuy) _ShoppingTile(s),
        ],
        if (bought.isNotEmpty) ...[
          const SizedBox(height: 16),
          Text('In the basket · ${bought.length}', style: tt.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          for (final s in bought) _ShoppingTile(s),
        ],
      ]),
    );
  }
}

class _ShoppingTile extends StatelessWidget {
  final ShoppingItem item;
  const _ShoppingTile(this.item);

  @override
  Widget build(BuildContext context) {
    final vm = context.read<ShoppingViewModel>();
    final cs = Theme.of(context).colorScheme;

    void toast(String? message) {
      if (message != null && context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
    }

    Future<void> toggle() async {
      HapticFeedback.selectionClick();
      if (vm.completesTrip(item)) showConfetti(context); // ticking the LAST unbought item completes the trip: celebrate
      toast(await vm.toggle(item)); // optimistic in the view model, so the tick is instant
    }

    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Dismissible(
        key: ValueKey('shop-${item.id}'),
        direction: DismissDirection.endToStart,
        background: Container(
          alignment: Alignment.centerRight,
          padding: const EdgeInsets.only(right: 24),
          decoration: BoxDecoration(color: cs.errorContainer, borderRadius: BorderRadius.circular(20)),
          child: const Icon(Icons.delete_outline),
        ),
        onDismissed: (_) async {
          HapticFeedback.mediumImpact();
          toast(await vm.remove(item.id));
        },
        child: Card(
          child: ListTile(
            onTap: toggle,
            leading: Checkbox(shape: const CircleBorder(), value: item.purchased, onChanged: (_) => toggle()),
            title: AnimatedDefaultTextStyle(
              duration: const Duration(milliseconds: 250),
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: item.purchased ? cs.outline : cs.onSurface,
                decoration: item.purchased ? TextDecoration.lineThrough : null,
              ),
              child: Text(item.name),
            ),
            subtitle: Text('${fmtQty(item.quantity)} ${item.unit}'),
            // Once bought, offer to move it into the pantry (opens the add form pre-filled).
            trailing: item.purchased
                ? TextButton.icon(
                    icon: const Icon(Icons.kitchen_outlined, size: 18),
                    label: const Text('To pantry'),
                    onPressed: () async {
                      final saved = await showItemForm(context, prefill: PantryDraft(name: item.name, category: 'Other', unit: item.unit, quantity: item.quantity));
                      if (saved == true) toast(await vm.remove(item.id)); // finished with this entry
                    },
                  )
                : null,
          ),
        ),
      ),
    );
  }
}
