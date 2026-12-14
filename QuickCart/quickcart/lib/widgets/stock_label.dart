import 'package:material_ui/material_ui.dart';

// More than 10: in stock. 1 to 10: low stock. 0: out of stock.
class StockLabel extends StatelessWidget {
  final int quantity;

  const StockLabel(this.quantity, {super.key});

  @override
  Widget build(BuildContext context) {
    final (text, color) = switch (quantity) {
      <= 0 => ('Out of Stock', Colors.red),
      <= 10 => ('Low Stock ($quantity available)', Colors.orange),
      _ => ('In Stock ($quantity available)', Colors.green),
    };

    return Text(
      text,
      style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.w600),
    );
  }
}
