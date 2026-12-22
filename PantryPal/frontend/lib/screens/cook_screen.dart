import '../widgets/press_scale.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/recipe.dart';
import '../services/recipe_service.dart';
import '../utils/app_theme.dart';
import '../viewmodels/recipe_viewmodel.dart';
import '../widgets/common.dart';
import '../widgets/fx.dart';

/// "What can we cook?" tab. Recipes come ranked from GET /api/recipes/suggestions: cookable ones that
/// rescue expiring food first. Swipe the carousel, open a recipe, then follow the step-by-step cook mode.
class CookScreen extends StatefulWidget {
  const CookScreen({super.key});
  @override
  State<CookScreen> createState() => _CookScreenState();
}

class _CookScreenState extends State<CookScreen> {
  final _pages = PageController(viewportFraction: .86);

  @override
  void dispose() { _pages.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<RecipeViewModel>(); // ranked recipes + the active filter
    final tt = Theme.of(context).textTheme;
    final list = vm.filtered;

    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Padding(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 4),
        child: Text('Cook tonight', style: tt.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
      ),
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 20),
        child: Text('Ranked by what you have, and what needs using up first.', style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
      ),
      const SizedBox(height: 12),
      SizedBox(
        height: 44,
        child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 16), children: [
          for (final (f, label, icon) in [(RecipeFilter.all, 'All', Icons.restaurant_menu), (RecipeFilter.ready, 'Ready now', Icons.check_circle_outline), (RecipeFilter.rescue, 'Saves food', Icons.eco_outlined)])
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: ChoiceChip(
                avatar: Icon(icon, size: 18),
                label: Text(label),
                selected: vm.filter == f,
                onSelected: (_) {
                  HapticFeedback.selectionClick();
                  vm.setFilter(f);
                  if (_pages.hasClients) _pages.jumpToPage(0);
                },
              ),
            ),
        ]),
      ),
      const SizedBox(height: 8),
      Expanded(
        child: list.isEmpty
            ? const EmptyView(icon: Icons.soup_kitchen_outlined, title: 'Nothing matches', subtitle: 'Stock a few more ingredients, or try another filter.')
            : PageView.builder(
                controller: _pages,
                itemCount: list.length,
                itemBuilder: (context, i) => AnimatedBuilder(
                  animation: _pages,
                  builder: (context, child) {
                    // Cards shrink slightly as they slide away from the centre for a depth effect.
                    final page = _pages.hasClients && _pages.position.haveDimensions ? _pages.page! : 0.0;
                    final scale = (1 - (page - i).abs() * .1).clamp(.88, 1.0);
                    return Transform.scale(scale: scale, child: child);
                  },
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(6, 8, 6, 24),
                    child: _RecipeCard(list[i], onTap: () => _openRecipe(context, list[i])),
                  ),
                ),
              ),
      ),
    ]);
  }

  void _openRecipe(BuildContext context, Recipe r) {
    HapticFeedback.selectionClick();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      showDragHandle: true,
      builder: (_) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: .92,
        minChildSize: .5,
        maxChildSize: .95,
        builder: (ctx, scroll) => _RecipeSheet(slug: r.slug, scroll: scroll),
      ),
    );
  }
}

class _RecipeCard extends StatelessWidget {
  final Recipe r;
  final VoidCallback onTap;
  const _RecipeCard(this.r, {required this.onTap});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    return PressScale(
      onTap: onTap,
      child: Hero(
        tag: 'recipe-${r.slug}',
        child: Material(
          color: Colors.transparent,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(28),
            child: Stack(fit: StackFit.expand, children: [
              Image.asset('assets/images/recipes/${r.slug}.jpg', fit: BoxFit.cover, cacheWidth: 900),
              const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment(0, -.2), end: Alignment.bottomCenter, colors: [Color(0x00000000), Color(0xE6000000)]))),
              Positioned(
                top: 14, left: 14, right: 14,
                child: Wrap(spacing: 6, runSpacing: 6, children: [
                  _Badge(r.canCook ? 'Ready to cook' : '${r.missingCount} missing', r.canCook ? cs.primary : AppTheme.warn, r.canCook ? Icons.check_circle : Icons.shopping_basket_outlined),
                  if (r.usesExpiring > 0) _Badge('Saves ${r.usesExpiring} expiring', cs.tertiary, Icons.eco),
                ]),
              ),
              Padding(
                padding: const EdgeInsets.all(20),
                child: Column(mainAxisAlignment: MainAxisAlignment.end, crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(r.title, style: tt.headlineSmall?.copyWith(color: Colors.white, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 4),
                  Text(r.blurb, style: const TextStyle(color: Colors.white70)),
                  const SizedBox(height: 10),
                  Row(children: [
                    const Icon(Icons.timer_outlined, color: Colors.white, size: 18),
                    const SizedBox(width: 4),
                    Text('${r.minutes} min', style: const TextStyle(color: Colors.white)),
                    const SizedBox(width: 16),
                    const Icon(Icons.people_outline, color: Colors.white, size: 18),
                    const SizedBox(width: 4),
                    Text('Serves ${r.servings}', style: const TextStyle(color: Colors.white)),
                  ]),
                ]),
              ),
            ]),
          ),
        ),
      ),
    );
  }
}

class _Badge extends StatelessWidget {
  final String label;
  final Color color;
  final IconData icon;
  const _Badge(this.label, this.color, this.icon);
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(20)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 14, color: Colors.white),
          const SizedBox(width: 4),
          Text(label, style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600)),
        ]),
      );
}

// ------------------------------------------------------------------ Recipe sheet

class _RecipeSheet extends StatelessWidget {
  final String slug;
  final ScrollController scroll;
  const _RecipeSheet({required this.slug, required this.scroll});

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<RecipeViewModel>();
    // Re-read from the view model so the sheet updates live (e.g. after adding missing items to the list).
    final r = vm.bySlug(slug);
    if (r == null) return const SizedBox.shrink();
    final cs = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final hasMissing = vm.hasMissing(r);
    final toAdd = vm.missingToAdd(r); // missing ingredients not already on the shopping list

    return ListView(controller: scroll, padding: EdgeInsets.zero, children: [
      ClipRRect(
        borderRadius: BorderRadius.circular(24),
        child: SizedBox(height: 200, child: Image.asset('assets/images/recipes/${r.slug}.jpg', fit: BoxFit.cover, cacheWidth: 900)),
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(r.title, style: tt.headlineMedium?.copyWith(fontWeight: FontWeight.w800)),
          const SizedBox(height: 4),
          Text('${r.minutes} min · serves ${r.servings}', style: TextStyle(color: cs.onSurfaceVariant)),
          const SizedBox(height: 20),
          Text('Ingredients', style: tt.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          for (final (idx, ing) in r.ingredients.indexed)
            FadeSlideIn(index: idx, child: _IngredientRow(ing)),
          const SizedBox(height: 20),
          if (toAdd.isNotEmpty)
            FilledButton.tonalIcon(
              style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)),
              icon: const Icon(Icons.add_shopping_cart),
              label: Text('Add ${toAdd.length} missing to shopping list'),
              onPressed: () async {
                final messenger = ScaffoldMessenger.of(context);
                HapticFeedback.lightImpact();
                final (count, error) = await vm.addMissing(r);
                messenger.showSnackBar(SnackBar(content: Text(error ?? '$count item(s) added to your list')));
              },
            )
          else if (hasMissing)
            const ListTile(leading: Icon(Icons.check), title: Text('Missing items are already on your shopping list')),
          const SizedBox(height: 12),
          FilledButton.icon(
            style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(56)),
            icon: const Icon(Icons.play_arrow_rounded),
            label: const Text('Start cooking'),
            onPressed: () {
              HapticFeedback.mediumImpact();
              Navigator.push(context, PageRouteBuilder(
                pageBuilder: (_, a, _) => FadeTransition(opacity: a, child: CookModeScreen(recipe: r)),
              ));
            },
          ),
        ]),
      ),
    ]);
  }
}

class _IngredientRow extends StatelessWidget {
  final RecipeIngredient ing;
  const _IngredientRow(this.ing);
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final (icon, color, note) = ing.available
        ? (ing.expiring ? (Icons.schedule, AppTheme.warn, 'Expires soon: use it now!') : (Icons.check_circle, cs.primary, 'In your pantry'))
        : (ing.expired ? (Icons.warning_amber_rounded, cs.error, 'Only expired stock: do not use') : (Icons.radio_button_unchecked, cs.outline, 'Missing'));
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: Icon(icon, color: color),
      title: Text(ing.name, style: const TextStyle(fontWeight: FontWeight.w600)),
      subtitle: Text(note, style: TextStyle(color: color)),
    );
  }
}

// ------------------------------------------------------------------ Cook mode

/// Full-screen, one-step-at-a-time guide with big text for use with messy hands.
/// Finishing it asks which ingredients were used up and removes them (logged as "saved" if still in date).
class CookModeScreen extends StatefulWidget {
  final Recipe recipe;
  const CookModeScreen({super.key, required this.recipe});
  @override
  State<CookModeScreen> createState() => _CookModeScreenState();
}

class _CookModeScreenState extends State<CookModeScreen> {
  final _pc = PageController();
  int _step = 0;

  Recipe get r => widget.recipe;

  @override
  void dispose() { _pc.dispose(); super.dispose(); }

  void _go(int to) {
    HapticFeedback.selectionClick();
    _pc.animateToPage(to, duration: const Duration(milliseconds: 350), curve: Curves.easeOutCubic);
  }

  Future<void> _finish() async {
    final vm = context.read<RecipeViewModel>();
    final usable = vm.usable(r);
    // Pre-ticked: ingredients that were about to expire, since those are the ones people finish.
    final defaults = vm.defaultUsedUp(r);
    final picked = {for (final i in usable) i.pantryItemId!: defaults.contains(i.pantryItemId)};
    final result = await showDialog<Set<int>>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setS) => AlertDialog(
          title: const Text('Bon appétit! 🍽️'),
          content: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('Did you use anything up? Tick it to remove it from your pantry.'),
            const SizedBox(height: 8),
            for (final i in usable)
              CheckboxListTile(
                contentPadding: EdgeInsets.zero,
                dense: true,
                value: picked[i.pantryItemId],
                title: Text(i.name),
                subtitle: i.expiring ? const Text('Expiring soon') : null,
                onChanged: (v) => setS(() => picked[i.pantryItemId!] = v ?? false),
              ),
          ]),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, <int>{}), child: const Text('Keep all')),
            FilledButton(onPressed: () => Navigator.pop(ctx, {for (final e in picked.entries) if (e.value) e.key}), child: const Text('Done')),
          ],
        ),
      ),
    );
    if (result == null || !mounted) return;
    final nav = Navigator.of(context);
    final messenger = ScaffoldMessenger.of(context);
    await vm.finishCooking(result); // removes the used-up ingredients (the view model skips ones already gone)
    HapticFeedback.heavyImpact();
    if (mounted) showConfetti(context);
    nav.popUntil((route) => route.isFirst);
    messenger.showSnackBar(SnackBar(content: Text(result.isEmpty ? 'Enjoy your ${r.title}!' : '${r.title} cooked. ${result.length} item(s) used up 🌱')));
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final last = r.steps.length - 1;
    return Scaffold(
      appBar: AppBar(
        title: Text(r.title),
        leading: IconButton(tooltip: 'Close', icon: const Icon(Icons.close), onPressed: () => Navigator.pop(context)),
      ),
      body: Column(children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: TweenAnimationBuilder<double>(
            tween: Tween(begin: 0, end: (_step + 1) / r.steps.length),
            duration: const Duration(milliseconds: 350),
            builder: (_, v, _) => ClipRRect(borderRadius: BorderRadius.circular(8), child: LinearProgressIndicator(value: v, minHeight: 8)),
          ),
        ),
        const SizedBox(height: 12),
        Text('Step ${_step + 1} of ${r.steps.length}', style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w600)),
        Expanded(
          child: PageView.builder(
            controller: _pc,
            itemCount: r.steps.length,
            onPageChanged: (i) => setState(() => _step = i),
            itemBuilder: (_, i) => Center(
              child: Padding(
                padding: const EdgeInsets.all(32),
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  CircleAvatar(radius: 36, backgroundColor: cs.primaryContainer, child: Text('${i + 1}', style: Theme.of(context).textTheme.headlineMedium?.copyWith(color: cs.onPrimaryContainer, fontWeight: FontWeight.w800))),
                  const SizedBox(height: 28),
                  Text(r.steps[i], textAlign: TextAlign.center, style: Theme.of(context).textTheme.headlineSmall?.copyWith(height: 1.35)),
                ]),
              ),
            ),
          ),
        ),
        SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
            child: Row(children: [
              if (_step > 0) Expanded(child: OutlinedButton(style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(56)), onPressed: () => _go(_step - 1), child: const Text('Back'))),
              if (_step > 0) const SizedBox(width: 12),
              Expanded(
                flex: 2,
                child: FilledButton.icon(
                  style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(56)),
                  icon: Icon(_step == last ? Icons.celebration : Icons.arrow_forward),
                  label: Text(_step == last ? 'Finish' : 'Next step'),
                  onPressed: _step == last ? _finish : () => _go(_step + 1),
                ),
              ),
            ]),
          ),
        ),
      ]),
    );
  }
}
