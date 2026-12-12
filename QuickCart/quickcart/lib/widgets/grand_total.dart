
import 'package:material_ui/material_ui.dart';

class GrandTotal extends StatelessWidget {
  final double total;

  const GrandTotal({
    super.key,
    required this.total,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [

        const Divider(
          thickness: 1,
          color: Colors.grey,
        ),

        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [

            const Text(
              'Grand Total',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),

            Text(
              '₹${total.toStringAsFixed(2)}',
              style: const TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.bold,
                color: Colors.blue,
              ),
            ),
          ],
        ),
      ],
    );
  }
}
