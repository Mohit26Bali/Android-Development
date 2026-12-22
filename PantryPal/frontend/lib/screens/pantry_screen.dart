import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/pantry_item.dart';
import '../utils/format.dart';
import '../viewmodels/pantry_viewmodel.dart';
import '../viewmodels/shopping_viewmodel.dart';
import '../widgets/common.dart';
import '../widgets/fx.dart';
import 'item_details_screen.dart';

/// Full pantry: live search + category/low-stock filter chips + swipe-to-consume with undo.
/// The search text, the filters and the consume/undo logic live in [PantryViewModel]; this screen only draws them.
class PantryScreen extends StatefulWidget {
  const PantryScreen({super.key});
  @override
  State<PantryScreen> createState() => _PantryScreenState();
}

class _PantryScreenState extends State<PantryScreen> {
  late final TextEditingController _search = TextEditingController(text: context.read<PantryViewModel>().query);

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<PantryViewModel>();
    final items = vm.filtered;

    return Column(children: [
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
        child: SearchBar(
          controller: _search,
          hintText: 'Search your pantry',
          leading: const Icon(Icons.search),
          elevation: const WidgetStatePropertyAll(0),
          onChanged: vm.setQuery,
        ),
      ),
      SizedBox(
        height: 48,
        child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 16), children: [
          FilterChip(
            label: const Text('Low stock'),
            avatar: const Icon(Icons.trending_down, size: 18),
            selected: vm.lowOnly,
            onSelected: vm.setLowOnly,
          ),
          const SizedBox(width: 8),
          for (final c in vm.categories)
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: FilterChip(label: Text(c), selected: vm.category == c, onSelected: (v) => vm.setCategory(v ? c : null)),
            ),
        ]),
      ),
      Expanded(
        child: RefreshIndicator(
          onRefresh: () => vm.load(silent: true),
          child: items.isEmpty
              // A ListView (not a plain widget) so pull-to-refresh also works on the empty state.
              ? ListView(children: [
                  SizedBox(
                    height: 380,
                    child: EmptyView(
                      icon: vm.items.isEmpty ? Icons.kitchen_outlined : Icons.search_off,
                      title: vm.items.isEmpty ? 'Your pantry is empty' : 'No matches',
                      subtitle: vm.items.isEmpty ? 'Tap “Add item” to stock your kitchen.' : 'Try a different search or clear the filters.',
                    ),
                  ),
                ])
              : ListView.separated(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 96),
                  itemCount: items.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 10),
                  itemBuilder: (ctx, i) => FadeSlideIn(index: i, child: _PantryTile(items[i])),
                ),
        ),
      ),
    ]);
  }
}

class _PantryTile extends StatelessWidget {
  final PantryItem item;
  const _PantryTile(this.item);

  /// Swipe left = "used up". The view model removes the item and remembers it; the snackbar's UNDO asks it to bring it back.
  Future<void> _consume(BuildContext context) async {
    final pantry = context.read<PantryViewModel>();
    final messenger = ScaffoldMessenger.of(context);
    HapticFeedback.mediumImpact();
    final error = await pantry.consume(item);
    messenger.clearSnackBars();
    if (error != null) {
      messenger.showSnackBar(SnackBar(content: Text(error)));
      return;
    }
    messenger.showSnackBar(SnackBar(
      content: Text('${item.name} marked as consumed'),
      action: SnackBarAction(label: 'UNDO', onPressed: pantry.undoConsume),
    ));
  }

  /// Swipe right = add to the shopping list.
  Future<void> _addToList(BuildContext context) async {
    final shopping = context.read<ShoppingViewModel>();
    final messenger = ScaffoldMessenger.of(context);
    HapticFeedback.lightImpact();
    final result = await shopping.addDirect(item.name, 1, item.unit);
    messenger
      ..clearSnackBars()
      ..showSnackBar(SnackBar(content: Text(result.message ?? '${item.name} added to shopping list')));
  }

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final cs = Theme.of(context).colorScheme;
    return Dismissible(
      key: ValueKey('pantry-${item.id}'),
      direction: DismissDirection.horizontal,
      // Swipe RIGHT: add to the shopping list. confirmDismiss returns false so the card springs back.
      background: Container(
        alignment: Alignment.centerLeft,
        padding: const EdgeInsets.only(left: 24),
        decoration: BoxDecoration(color: cs.tertiaryContainer, borderRadius: BorderRadius.circular(20)),
        child: const Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(Icons.add_shopping_cart),
          SizedBox(width: 8),
          Text('Add to list', style: TextStyle(fontWeight: FontWeight.w600)),
        ]),
      ),
      confirmDismiss: (dir) async {
        if (dir == DismissDirection.startToEnd) {
          await _addToList(context);
          return false;
        }
        return true;
      },
      // Swipe LEFT: used up.
      secondaryBackground: Container(
        alignment: Alignment.centerRight,
        padding: const EdgeInsets.only(right: 24),
        decoration: BoxDecoration(color: cs.primaryContainer, borderRadius: BorderRadius.circular(20)),
        child: const Row(mainAxisSize: MainAxisSize.min, children: [
          Text('Used up', style: TextStyle(fontWeight: FontWeight.w600)),
          SizedBox(width: 8),
          Icon(Icons.check_circle_outline),
        ]),
      ),
      onDismissed: (_) => _consume(context),
      child: Card(
        child: InkWell(
          borderRadius: BorderRadius.circular(20),
          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ItemDetailsScreen(itemId: item.id))),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(children: [
              CategoryAvatar(item),
              const SizedBox(width: 14),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(item.name, style: tt.titleMedium?.copyWith(fontWeight: FontWeight.w600)),
                  const SizedBox(height: 2),
                  Text(item.category, style: TextStyle(color: cs.onSurfaceVariant)),
                  if (item.expiryDate != null) ...[const SizedBox(height: 6), ExpiryChip(item)],
                  // Shelf life left, calculated by the backend (freshnessPercent).
                  if (item.freshnessPercent != null) ...[
                    const SizedBox(height: 8),
                    FreshnessBar(percent: item.freshnessPercent!, color: statusColor(context, item.status)),
                  ],
                ]),
              ),
              Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                Text('${fmtQty(item.quantity)} ${item.unit}', style: tt.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
                if (item.lowStock)
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Chip(label: const Text('Low'), visualDensity: VisualDensity.compact, padding: EdgeInsets.zero, avatar: const Icon(Icons.trending_down, size: 14)),
                  ),
              ]),
            ]),
          ),
        ),
      ),
    );
  }
}
