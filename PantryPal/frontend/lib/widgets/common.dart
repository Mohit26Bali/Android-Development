import 'package:material_ui/material_ui.dart';
import '../models/expiry_status.dart';
import '../models/pantry_item.dart';
import '../utils/constants.dart';
import '../utils/format.dart';
import '../utils/app_theme.dart';

// ---------- Category visuals ----------

IconData categoryIcon(String c) => switch (c) {
      'Dairy' => Icons.icecream_outlined,
      'Vegetables' => Icons.eco_outlined,
      'Fruits' => Icons.apple_outlined,
      'Bakery' => Icons.bakery_dining_outlined,
      'Grains' => Icons.grain,
      'Meat' => Icons.set_meal_outlined,
      'Beverages' => Icons.local_drink_outlined,
      'Snacks' => Icons.cookie_outlined,
      'Sauces' => Icons.water_drop_outlined,
      'Spices' => Icons.spa_outlined,
      'Pantry' => Icons.kitchen_outlined,
      _ => Icons.shopping_basket_outlined,
    };

/// Bundled Pexels photo for a category (see tools/fetch_images.js). Unknown categories use "other".
String categoryPhoto(String c) => categories.contains(c) ? 'assets/images/categories/${c.toLowerCase()}.jpg' : 'assets/images/categories/other.jpg';

Color statusColor(BuildContext c, ExpiryStatus s) => switch (s) {
      ExpiryStatus.expired => Theme.of(c).colorScheme.error,
      ExpiryStatus.expiringSoon => AppTheme.warn,
      ExpiryStatus.fresh => Theme.of(c).colorScheme.primary,
      ExpiryStatus.noExpiry => Theme.of(c).colorScheme.outline,
    };

String expiryLabel(PantryItem i) {
  final d = i.daysUntilExpiry;
  if (d == null) return 'No expiry';
  if (d < -1) return 'Expired ${-d} days ago';
  if (d == -1) return 'Expired yesterday';
  if (d == 0) return 'Expires today';
  if (d == 1) return 'Expires tomorrow';
  return 'Expires in $d days';
}

/// Rounded square with the category icon, tinted by expiry status. [Hero] makes it fly into the details page.
class CategoryAvatar extends StatelessWidget {
  final PantryItem item;
  final double size;
  const CategoryAvatar(this.item, {super.key, this.size = 48});
  @override
  Widget build(BuildContext context) {
    final c = statusColor(context, item.status);
    return Hero(
      tag: 'avatar-${item.id}',
      // Real photo for the category, framed by a ring in the expiry-status colour (green/amber/red).
      child: Container(
        width: size, height: size,
        padding: const EdgeInsets.all(2.5),
        decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(size * .34)),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(size * .3),
          child: Image.asset(
            categoryPhoto(item.category),
            fit: BoxFit.cover,
            cacheWidth: (size * 3).round(), // decode small: keeps memory low in long lists
            errorBuilder: (_, _, _) => Icon(categoryIcon(item.category), color: Colors.white, size: size * .5),
          ),
        ),
      ),
    );
  }
}

class ExpiryChip extends StatelessWidget {
  final PantryItem item;
  const ExpiryChip(this.item, {super.key});
  @override
  Widget build(BuildContext context) {
    final c = statusColor(context, item.status);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: c.withValues(alpha: .14), borderRadius: BorderRadius.circular(20)),
      child: Text(expiryLabel(item), style: TextStyle(color: c, fontSize: 12, fontWeight: FontWeight.w600)),
    );
  }
}

// ---------- Loading / error / empty states ----------
/// Pulsing grey placeholders shown while the first load is in flight (feels faster than a spinner).
class SkeletonList extends StatefulWidget {
  final int count;
  const SkeletonList({super.key, this.count = 6});
  @override
  State<SkeletonList> createState() => _SkeletonListState();
}

class _SkeletonListState extends State<SkeletonList> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 900))..repeat(reverse: true);
  @override
  void dispose() { _c.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) {
    final base = Theme.of(context).colorScheme.surfaceContainerHighest;
    return FadeTransition(
      opacity: Tween(begin: .4, end: 1.0).animate(_c),
      child: ListView.separated(
        physics: const NeverScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        itemCount: widget.count,
        separatorBuilder: (_, _) => const SizedBox(height: 12),
        itemBuilder: (_, _) => Container(height: 72, decoration: BoxDecoration(color: base, borderRadius: BorderRadius.circular(20))),
      ),
    );
  }
}

class ErrorView extends StatelessWidget {
  final String message;
  final bool isNetwork;
  final VoidCallback onRetry;
  final VoidCallback? onSettings;
  const ErrorView({super.key, required this.message, required this.isNetwork, required this.onRetry, this.onSettings});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Icon(isNetwork ? Icons.wifi_off_rounded : Icons.error_outline, size: 72, color: cs.error),
          const SizedBox(height: 16),
          Text(isNetwork ? 'Can\'t reach your pantry' : 'The pantry door is stuck', style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 8),
          Text(message, textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant)),
          const SizedBox(height: 24),
          FilledButton.icon(onPressed: onRetry, icon: const Icon(Icons.refresh), label: const Text('Try again')),
          if (onSettings != null) TextButton.icon(onPressed: onSettings, icon: const Icon(Icons.settings_ethernet), label: const Text('Change server address')),
        ]),
      ),
    );
  }
}

class EmptyView extends StatelessWidget {
  final IconData icon;
  final String title, subtitle;
  final Widget? action;
  const EmptyView({super.key, required this.icon, required this.title, required this.subtitle, this.action});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Container(
            padding: const EdgeInsets.all(28),
            decoration: BoxDecoration(color: cs.primaryContainer.withValues(alpha: .5), shape: BoxShape.circle),
            child: Icon(icon, size: 56, color: cs.primary),
          ),
          const SizedBox(height: 20),
          Text(title, style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 6),
          Text(subtitle, textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant)),
          if (action != null) ...[const SizedBox(height: 20), action!],
        ]),
      ),
    );
  }
}

/// Numbers count up from 0 when the card first appears (and animate between values on refresh).
class CountUp extends StatelessWidget {
  final int value;
  final TextStyle? style;
  const CountUp(this.value, {super.key, this.style});
  @override
  Widget build(BuildContext context) => MediaQuery.disableAnimationsOf(context) ? Text('$value', style: style) : TweenAnimationBuilder<int>(
        tween: IntTween(begin: 0, end: value),
        duration: const Duration(milliseconds: 700),
        curve: Curves.easeOutCubic,
        builder: (_, v, _) => Text('$v', style: style),
      );
}

/// - [qty] + control used on the details page. Long-press repeats are intentionally omitted for simplicity.
class QtyStepper extends StatelessWidget {
  final double value;
  final String unit;
  final VoidCallback onMinus, onPlus;
  const QtyStepper({super.key, required this.value, required this.unit, required this.onMinus, required this.onPlus});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Row(mainAxisAlignment: MainAxisAlignment.center, children: [
      IconButton.filledTonal(onPressed: onMinus, iconSize: 32, icon: const Icon(Icons.remove)),
      const SizedBox(width: 20),
      Column(children: [
        AnimatedSwitcher(
          duration: const Duration(milliseconds: 200),
          transitionBuilder: (c, a) => ScaleTransition(scale: a, child: FadeTransition(opacity: a, child: c)),
          child: Text(fmtQty(value), key: ValueKey(value), style: Theme.of(context).textTheme.displayMedium?.copyWith(fontWeight: FontWeight.w700)),
        ),
        Text(unit, style: TextStyle(color: cs.onSurfaceVariant)),
      ]),
      const SizedBox(width: 20),
      IconButton.filled(onPressed: onPlus, iconSize: 32, icon: const Icon(Icons.add)),
    ]);
  }
}
