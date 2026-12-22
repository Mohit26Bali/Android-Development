import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import '../models/pantry_item.dart';
import '../models/pantry_stats.dart';
import '../models/recipe.dart';
import '../utils/app_theme.dart';
import '../utils/format.dart';
import '../viewmodels/dashboard_viewmodel.dart';
import '../viewmodels/pantry_viewmodel.dart';
import '../widgets/common.dart';
import '../widgets/fx.dart';
import 'item_details_screen.dart';
import 'account_sheet.dart';

/// Tab indexes (must match HomeShell): 0 Home, 1 Pantry, 2 Cook, 3 Shopping, 4 Expiring.
/// Answers "What do we have? What is expiring? What should we buy?" at a glance.
class DashboardScreen extends StatelessWidget {
  final void Function(int tab) onNavigate;
  const DashboardScreen({super.key, required this.onNavigate});

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<DashboardViewModel>(); // what the dashboard shows (summary, stats, ring counts, top recipe)
    final pantry = context.read<PantryViewModel>(); // for errors, retry and the list filters the cards deep-link to
    final s = vm.summary!;
    final cs = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;

    final topRecipe = vm.topRecipe;

    return RefreshIndicator(
      edgeOffset: 120,
      onRefresh: vm.refresh, // pull-to-refresh
      child: CustomScrollView(slivers: [
        // Collapsing photo header with parallax: the image scrolls slower than the content.
        SliverAppBar(
          expandedHeight: 230,
          pinned: true,
          stretch: true,
          backgroundColor: cs.primary,
          foregroundColor: Colors.white,
          actions: const [AccountButton()],
          flexibleSpace: FlexibleSpaceBar(
            collapseMode: CollapseMode.parallax,
            stretchModes: const [StretchMode.zoomBackground],
            titlePadding: const EdgeInsetsDirectional.only(start: 20, bottom: 14),
            title: const Text('PantryPal', style: TextStyle(fontWeight: FontWeight.w800, color: Colors.white)),
            background: Stack(fit: StackFit.expand, children: [
              Image.asset('assets/images/hero.jpg', fit: BoxFit.cover),
              // Dark gradient so white text stays readable on any photo.
              const DecoratedBox(
                decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x66000000), Color(0xCC000000)])),
              ),
              Positioned(
                left: 20, right: 20, bottom: 50,
                child: Text(
                  vm.headline,
                  style: tt.titleMedium?.copyWith(color: Colors.white.withValues(alpha: .92)),
                ),
              ),
            ]),
          ),
        ),
        // Offline banner: shown when a background refresh failed but we still have older data.
        if (pantry.error != null)
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
              child: Card(
                color: cs.errorContainer,
                child: ListTile(
                  leading: Icon(Icons.wifi_off, color: cs.onErrorContainer),
                  title: Text(pantry.error!.message, style: TextStyle(color: cs.onErrorContainer)),
                  trailing: TextButton(onPressed: pantry.load, child: const Text('Retry')),
                ),
              ),
            ),
          ),
        // Pantry health: animated donut + legend.
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
            child: FadeSlideIn(
              index: 0,
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(18),
                  child: Row(children: [
                    FreshnessRing(
                      size: 132,
                      fresh: vm.fresh, soon: vm.expiringSoon,
                      expired: vm.expired, none: vm.noExpiry,
                      freshColor: cs.primary, soonColor: AppTheme.warn, expiredColor: cs.error, noneColor: cs.outlineVariant,
                      centre: Column(mainAxisSize: MainAxisSize.min, children: [
                        CountUp(s.totalItems, style: tt.headlineMedium?.copyWith(fontWeight: FontWeight.w800)),
                        Text('items', style: TextStyle(color: cs.onSurfaceVariant)),
                      ]),
                    ),
                    const SizedBox(width: 20),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('Pantry health', style: tt.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
                        const SizedBox(height: 10),
                        _Legend(cs.primary, 'Fresh', vm.fresh),
                        _Legend(AppTheme.warn, 'Use soon', vm.expiringSoon),
                        _Legend(cs.error, 'Expired', vm.expired),
                        _Legend(cs.outlineVariant, 'No expiry', vm.noExpiry),
                      ]),
                    ),
                  ]),
                ),
              ),
            ),
          ),
        ),
        // Gamified waste stats from the consumption log.
        if (vm.stats != null)
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
              child: FadeSlideIn(index: 1, child: _SavedCard(vm.stats!)),
            ),
          ),
        SliverPadding(
          padding: const EdgeInsets.all(16),
          sliver: SliverGrid.count(
            crossAxisCount: 2,
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
            childAspectRatio: 1.35,
            children: [
              FadeSlideIn(index: 2, child: _StatCard(label: 'Total items', value: s.totalItems, icon: Icons.inventory_2_outlined, color: cs.primary, onTap: () { pantry.setLowOnly(false); onNavigate(1); })),
              FadeSlideIn(index: 3, child: _StatCard(label: 'Expiring soon', value: s.expiringSoon + s.expired, icon: Icons.hourglass_bottom, color: s.expired > 0 ? cs.error : AppTheme.warn, onTap: () => onNavigate(4))),
              FadeSlideIn(index: 4, child: _StatCard(label: 'Low stock', value: s.lowStock, icon: Icons.trending_down, color: cs.tertiary, onTap: () { pantry.setLowOnly(true); onNavigate(1); })),
              FadeSlideIn(index: 5, child: _StatCard(label: 'Shopping list', value: s.shoppingListCount, icon: Icons.shopping_cart_outlined, color: cs.secondary, onTap: () => onNavigate(3))),
            ],
          ),
        ),
        // "Cook tonight": the best recipe for the current pantry. Tap to open the Cook tab.
        if (topRecipe != null)
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
              child: FadeSlideIn(index: 6, child: _CookTeaser(topRecipe, onTap: () => onNavigate(2))),
            ),
          ),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 8),
            child: Row(children: [
              Text('Use soon', style: tt.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
              const Spacer(),
              TextButton(onPressed: () => onNavigate(4), child: const Text('See all')),
            ]),
          ),
        ),
        if (s.useSoon.isEmpty)
          const SliverToBoxAdapter(child: Padding(padding: EdgeInsets.all(24), child: EmptyView(icon: Icons.check_circle_outline, title: 'Nothing expiring', subtitle: 'Everything in your pantry is fresh for now.')))
        else
          SliverList.separated(
            itemCount: s.useSoon.length,
            separatorBuilder: (_, _) => const SizedBox(height: 10),
            itemBuilder: (_, i) => Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: FadeSlideIn(index: i, child: UseSoonTile(s.useSoon[i]))),
          ),
        const SliverToBoxAdapter(child: SizedBox(height: 96)), // room for the FAB
      ]),
    );
  }
}

class _Legend extends StatelessWidget {
  final Color color;
  final String label;
  final int value;
  const _Legend(this.color, this.label, this.value);
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 3),
        child: Row(children: [
          Container(width: 10, height: 10, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
          const SizedBox(width: 8),
          Expanded(child: Text(label)),
          Text('$value', style: const TextStyle(fontWeight: FontWeight.w700)),
        ]),
      );
}

/// "You saved 86% of your food" card driven by GET /api/pantry/stats.
class _SavedCard extends StatelessWidget {
  final PantryStats stats;
  const _SavedCard(this.stats);
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final none = stats.savedTotal + stats.wastedTotal == 0;
    return Card(
      color: cs.primaryContainer,
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Row(children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: cs.primary.withValues(alpha: .15), shape: BoxShape.circle),
            child: Icon(Icons.eco, color: cs.primary, size: 30),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                CountUp(stats.savedPercent, style: tt.headlineMedium?.copyWith(fontWeight: FontWeight.w800, color: cs.onPrimaryContainer)),
                Text('%', style: tt.titleLarge?.copyWith(fontWeight: FontWeight.w800, color: cs.onPrimaryContainer)),
                const SizedBox(width: 8),
                Padding(padding: const EdgeInsets.only(bottom: 4), child: Text('of food saved', style: TextStyle(color: cs.onPrimaryContainer))),
              ]),
              Text(
                none ? 'Use up items before they expire to build your score.' : '${stats.savedTotal} used in time · ${stats.wastedTotal} wasted · ${stats.consumedThisWeek} this week',
                style: TextStyle(color: cs.onPrimaryContainer.withValues(alpha: .8), fontSize: 12.5),
              ),
            ]),
          ),
        ]),
      ),
    );
  }
}

class _CookTeaser extends StatelessWidget {
  final Recipe recipe;
  final VoidCallback onTap;
  const _CookTeaser(this.recipe, {required this.onTap});
  @override
  Widget build(BuildContext context) => ClipRRect(
        borderRadius: BorderRadius.circular(24),
        child: InkWell(
          onTap: onTap,
          child: SizedBox(
            height: 150,
            child: Stack(fit: StackFit.expand, children: [
              Image.asset('assets/images/recipes/${recipe.slug}.jpg', fit: BoxFit.cover, cacheWidth: 900),
              const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x00000000), Color(0xCC000000)]))),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.end, children: [
                  Text(recipe.usesExpiring > 0 ? 'COOK TONIGHT · saves ${recipe.usesExpiring} expiring' : 'COOK TONIGHT', style: const TextStyle(color: Colors.white70, fontSize: 12, letterSpacing: 1, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 2),
                  Text(recipe.title, style: Theme.of(context).textTheme.titleLarge?.copyWith(color: Colors.white, fontWeight: FontWeight.w800)),
                  Text('${recipe.minutes} min · ${recipe.canCook ? 'you have everything' : '${recipe.missingCount} missing'}', style: const TextStyle(color: Colors.white70)),
                ]),
              ),
            ]),
          ),
        ),
      );
}

class _StatCard extends StatelessWidget {
  final String label;
  final int value;
  final IconData icon;
  final Color color;
  final VoidCallback onTap;
  const _StatCard({required this.label, required this.value, required this.icon, required this.color, required this.onTap});
  @override
  Widget build(BuildContext context) => Card(
        color: color.withValues(alpha: .12),
        child: InkWell(
          borderRadius: BorderRadius.circular(20),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              Icon(icon, color: color),
              CountUp(value, style: Theme.of(context).textTheme.displaySmall?.copyWith(color: color, fontWeight: FontWeight.w800)),
              Text(label, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
            ]),
          ),
        ),
      );
}

class UseSoonTile extends StatelessWidget {
  final PantryItem item;
  const UseSoonTile(this.item, {super.key});
  @override
  Widget build(BuildContext context) => Card(
        child: ListTile(
          contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
          leading: CategoryAvatar(item),
          title: Text(item.name, style: const TextStyle(fontWeight: FontWeight.w600)),
          subtitle: Padding(padding: const EdgeInsets.only(top: 4), child: Align(alignment: Alignment.centerLeft, child: ExpiryChip(item))),
          trailing: Text('${fmtQty(item.quantity)} ${item.unit}'),
          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ItemDetailsScreen(itemId: item.id))),
        ),
      );
}
