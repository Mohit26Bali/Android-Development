import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import '../viewmodels/server_settings_viewmodel.dart';

/// Lets the user point the phone at the PC running Spring Boot (e.g. http://192.168.3.13:8087).
/// Works before sign-in too, because the phone needs the right address before it can load the profile picker.
Future<void> showServerDialog(BuildContext context, {VoidCallback? onSaved}) {
  final settings = context.read<ServerSettingsViewModel>();
  final ctrl = TextEditingController(text: settings.baseUrl);
  return showDialog(
    context: context,
    builder: (ctx) => AlertDialog(
      title: const Text('Server address'),
      content: Column(mainAxisSize: MainAxisSize.min, children: [
        const Text("Use your PC's Wi-Fi IP and the backend port (8087), with the phone on the same network."),
        const SizedBox(height: 12),
        TextField(controller: ctrl, keyboardType: TextInputType.url, decoration: const InputDecoration(labelText: 'Base URL')),
      ]),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
        FilledButton(
          style: FilledButton.styleFrom(minimumSize: const Size(100, 46)),
          onPressed: () async {
            Navigator.pop(ctx);
            await settings.save(ctrl.text);
            onSaved?.call();
          },
          child: const Text('Save'),
        ),
      ],
    ),
  );
}
