import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../screens/cart_screen.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/cart_viewmodel.dart';

// App bar cart icon with a live item-count badge
class CartButton extends StatelessWidget {
  const CartButton({super.key});

  @override
  Widget build(BuildContext context) {
    // Admins have no cart
    if (!context.watch<AuthViewModel>().isCustomer) {
      return const SizedBox.shrink();
    }

    final count = context.watch<CartViewModel>().totalQuantity;

    return IconButton(
      tooltip: 'Cart',
      onPressed: () {
        Navigator.of(context)
            .push(MaterialPageRoute(builder: (_) => const CartScreen()));
      },
      icon: Badge(
        isLabelVisible: count > 0,
        label: Text('$count'),
        child: const Icon(Icons.shopping_cart_outlined),
      ),
    );
  }
}
