import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../utils/format.dart';
import '../viewmodels/view_model_factory.dart';
import '../viewmodels/item_details_viewmodel.dart';
import '../viewmodels/pantry_viewmodel.dart';
import '../viewmodels/shopping_viewmodel.dart';
import '../widgets/common.dart';
import '../widgets/fx.dart';
import 'item_form.dart';

/// The item details page. It creates its own [ItemDetailsViewModel] (bound to this item id), which reads the item LIVE from
/// the pantry view model so stepper changes and edits show instantly, and owns the stepper rule and the consume / add-to-list actions.
class ItemDetailsScreen extends StatelessWidget {
  final int itemId;
  const ItemDetailsScreen({super.key, required this.itemId});

  @override
  Widget build(BuildContext context) => ChangeNotifierProvider(
        create: (_) => context.read<ViewModelFactory>().itemDetails(context.read<PantryViewModel>(), context.read<ShoppingViewModel>(), itemId),
        child: const _ItemDetailsBody(),
      );
}

class _ItemDetailsBody extends StatelessWidget {
  const _ItemDetailsBody();

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<ItemDetailsViewModel>();
    final item = vm.item;
    if (item == null) {
      // The item was consumed/deleted: leave this page.
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (context.mounted && Navigator.canPop(context)) Navigator.pop(context);
      });
      return const Scaffold();
    }
    final cs = Theme.of(context).colorScheme;
    final c = statusColor(context, item.status);

    Future<void> consume() async {
      final nav = Navigator.of(context);
      final messenger = ScaffoldMessenger.of(context);
      final inDate = vm.consumedInDate; // read BEFORE the item disappears
      final error = await vm.consume();
      if (error != null) {
        messenger.showSnackBar(SnackBar(content: Text(error)));
        return;
      }
      HapticFeedback.mediumImpact();
      // Celebrate only when the item was still good ("saved"), not when clearing out expired food.
      if (inDate && context.mounted) showConfetti(context);
      nav.pop();
      messenger.showSnackBar(SnackBar(content: Text('${item.name} marked as consumed')));
    }

    Future<void> step(int direction) async {
      HapticFeedback.selectionClick();
      final result = await vm.step(direction);
      if (!context.mounted) return;
      if (result == StepResult.askConsume) {
        // Reaching zero means "used up": ask first, because the backend rejects quantity <= 0.
        HapticFeedback.heavyImpact();
        showDialog<void>(
          context: context,
          builder: (ctx) => AlertDialog(
            title: const Text('Used it all?'),
            content: Text('Mark ${item.name} as consumed and remove it from the pantry?'),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Keep')),
              FilledButton(
                  onPressed: () {
                    Navigator.pop(ctx);
                    consume();
                  },
                  child: const Text('Consumed')),
            ],
          ),
        );
      } else if (result == StepResult.failed && vm.lastError != null) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(vm.lastError!)));
      }
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(item.name),
        actions: [IconButton(icon: const Icon(Icons.edit_outlined), tooltip: 'Edit', onPressed: () => showItemForm(context, existing: item))],
      ),
      body: ListView(padding: const EdgeInsets.all(20), children: [
        // Large photo; the Hero tag flies the small list avatar into this header.
        Hero(
          tag: 'avatar-${item.id}',
          child: Container(
            height: 200,
            padding: const EdgeInsets.all(3),
            decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(30)),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(27),
              child: Stack(fit: StackFit.expand, children: [
                Image.asset(categoryPhoto(item.category), fit: BoxFit.cover, cacheWidth: 900),
                const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.center, end: Alignment.bottomCenter, colors: [Color(0x00000000), Color(0x99000000)]))),
              ]),
            ),
          ),
        ),
        const SizedBox(height: 16),
        Center(child: ExpiryChip(item)),
        if (item.freshnessPercent != null) ...[
          const SizedBox(height: 14),
          Row(children: [
            Text('Freshness', style: TextStyle(color: cs.onSurfaceVariant)),
            const Spacer(),
            Text('${item.freshnessPercent}% shelf life left', style: TextStyle(color: c, fontWeight: FontWeight.w700)),
          ]),
          const SizedBox(height: 6),
          FreshnessBar(percent: item.freshnessPercent!, color: c),
        ],
        const SizedBox(height: 28),
        Card(
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 24, horizontal: 16),
            child: Column(children: [
              Text('How much is left?', style: TextStyle(color: cs.onSurfaceVariant)),
              const SizedBox(height: 12),
              QtyStepper(
                value: item.quantity,
                unit: item.unit,
                onPlus: () => step(1),
                onMinus: () => step(-1),
              ),
              if (item.lowStock)
                Padding(
                  padding: const EdgeInsets.only(top: 16),
                  child: Text('Running low. Consider adding it to your shopping list.', style: TextStyle(color: cs.tertiary)),
                ),
            ]),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Column(children: [
            _row(Icons.category_outlined, 'Category', item.category),
            _row(Icons.event_outlined, 'Expiry date', item.expiryDate == null ? 'None' : DateFormat('EEE, d MMM yyyy').format(item.expiryDate!), color: c),
            _row(Icons.notifications_active_outlined, 'Low-stock alert', item.minimumQuantity == null ? 'Not set' : 'At ${fmtQty(item.minimumQuantity!)} ${item.unit}'),
          ]),
        ),
        const SizedBox(height: 24),
        FilledButton.tonalIcon(
          onPressed: () async {
            final messenger = ScaffoldMessenger.of(context);
            final error = await vm.addToShoppingList();
            HapticFeedback.lightImpact();
            messenger.showSnackBar(SnackBar(content: Text(error ?? '${item.name} added to shopping list')));
          },
          style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)),
          icon: const Icon(Icons.add_shopping_cart),
          label: const Text('Add to shopping list'),
        ),
        const SizedBox(height: 12),
        OutlinedButton.icon(
          onPressed: consume,
          style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(52), foregroundColor: cs.error),
          icon: const Icon(Icons.check_circle_outline),
          label: const Text('Mark as consumed'),
        ),
      ]),
    );
  }

  Widget _row(IconData icon, String label, String value, {Color? color}) => ListTile(
        leading: Icon(icon),
        title: Text(label),
        trailing: Text(value, style: TextStyle(fontWeight: FontWeight.w600, color: color)),
      );
}
