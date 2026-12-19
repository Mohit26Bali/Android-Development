import 'package:material_ui/material_ui.dart';

/// Asks the customer to type their password again before a money action.
/// Returns the password, or null when cancelled. It owns its text field, so
/// the controller is disposed only after the dialog has closed.
class PasswordDialog extends StatefulWidget {
  final String title;
  final String message;
  final String actionLabel;

  const PasswordDialog({
    super.key,
    required this.title,
    required this.message,
    this.actionLabel = 'Confirm',
  });

  @override
  State<PasswordDialog> createState() => _PasswordDialogState();
}

class _PasswordDialogState extends State<PasswordDialog> {
  final _password = TextEditingController();
  bool _empty = false;

  @override
  void dispose() {
    _password.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Text(widget.title),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(widget.message),
          const SizedBox(height: 16),
          TextField(
            controller: _password,
            obscureText: true,
            autofocus: true,
            decoration: InputDecoration(
              labelText: 'Your password',
              errorText: _empty ? 'Password needed' : null,
            ),
          ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: () {
            if (_password.text.isEmpty) {
              setState(() => _empty = true);
              return;
            }
            Navigator.pop(context, _password.text);
          },
          child: Text(widget.actionLabel),
        ),
      ],
    );
  }
}
