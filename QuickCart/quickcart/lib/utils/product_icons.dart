import 'package:material_ui/material_ui.dart';

// Map product IDs to Flutter icons
IconData getProductIcon(int id) {
  switch (id) {
    case 201:
      return Icons.mouse;
    case 202:
      return Icons.keyboard;
    case 203:
      return Icons.usb;
    case 204:
      return Icons.headphones;
    case 205:
      return Icons.laptop;
    case 206:
      return Icons.videocam;
    case 207:
      return Icons.battery_charging_full;
    case 208:
      return Icons.watch;
    default:
      return Icons.shopping_bag;
  }
}
