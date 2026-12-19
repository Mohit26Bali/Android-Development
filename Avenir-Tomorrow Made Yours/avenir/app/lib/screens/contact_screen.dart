import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/support_request.dart';
import '../theme.dart';
import '../utils/format.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/support_viewmodel.dart';
import '../widgets/image_tile.dart';
import '../widgets/profile_button.dart';
import 'cards_screen.dart';

// The bank's details. They are made up, like the bank.
const _phone = '+33 1 84 00 12 34';
const _email = 'support@avenir-bank.example';
const _address = "12 Rue de l'Avenir, 75008 Paris";

const _topics = {
  'GENERAL': 'General question',
  'CARD': 'My card',
  'ACCOUNT': 'My account',
  'PAYMENT': 'A payment or transfer',
  'LOAN': 'A loan or deposit',
  'OTHER': 'Something else',
};

const _faq = [
  (
    'I lost my card. What do I do?',
    'Open the Cards tab and tap Freeze. No payment will go through until you unfreeze it. '
        'Then call us so we can replace it.',
  ),
  (
    'How long do transfers take?',
    'Transfers between Avenir accounts arrive at once. You will see them in your statement and in Notifications.',
  ),
  (
    'I forgot my password.',
    'Call us and we will help you get back in. To change a password you know, open Profile and tap Change password.',
  ),
  (
    'Why was my payment refused?',
    'The most common reasons are a frozen card, a daily limit, or not enough balance. The message on the screen says which.',
  ),
  (
    'Can I close a fixed deposit early?',
    'Yes. You get your money back at once but no interest, because the term was not finished.',
  ),
];

/// Contact us: how to reach the bank, quick answers, and a form to write to us.
class ContactScreen extends StatefulWidget {
  const ContactScreen({super.key});

  @override
  State<ContactScreen> createState() => _ContactScreenState();
}

class _ContactScreenState extends State<ContactScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    if (!mounted) return;
    final vm = context.read<SupportViewModel>();
    final auth = context.read<AuthViewModel>();

    await vm.load();
    if (vm.sessionExpired) await auth.logout();
  }

  void _say(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  // Tapping a detail copies it, so it can be pasted into the phone or mail app
  Future<void> _copy(String label, String value) async {
    try {
      await Clipboard.setData(ClipboardData(text: value));
      if (mounted) _say('$label copied');
    } catch (_) {
      if (mounted) _say('Could not copy. Please type it in yourself');
    }
  }

  Future<void> _write() async {
    final result = await showDialog<(String, String, String)>(
      context: context,
      builder: (_) => const _MessageDialog(),
    );
    if (result == null || !mounted) return;

    final failure = await context.read<SupportViewModel>().send(
      result.$1,
      result.$2,
      result.$3,
    );
    if (!mounted) return;
    _say(failure ?? 'Message sent. We will get back to you');
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<SupportViewModel>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Contact us'),
        actions: const [ProfileButton()],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            ImageTile(
              title: 'We are here to help',
              subtitle: 'Call, write or visit. Open every day.',
              image: 'assets/promo/support.jpg',
              icon: Icons.support_agent,
              onTap: () {},
            ),
            const SizedBox(height: 4),
            Card(
              child: Column(
                children: [
                  _Detail(Icons.phone_outlined, 'Call us', '$_phone\nEvery day, 24 hours',
                      () => _copy('Phone number', _phone)),
                  _Detail(Icons.email_outlined, 'Email us', _email,
                      () => _copy('Email address', _email)),
                  _Detail(Icons.location_on_outlined, 'Visit us', '$_address\nMon to Sat, 9:00 to 18:00',
                      () => _copy('Address', _address)),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Card(
              color: Colors.redAccent.withValues(alpha: 0.12),
              child: ListTile(
                leading: const Icon(Icons.ac_unit, color: Colors.redAccent),
                title: const Text('Lost or stolen card?'),
                subtitle: const Text('Freeze it now, then call us'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const CardsScreen()),
                ),
              ),
            ),
            const SizedBox(height: 20),
            const Text('Quick answers', style: TextStyle(fontSize: 16)),
            const SizedBox(height: 8),
            for (final q in _faq)
              Card(
                child: ExpansionTile(
                  shape: const Border(),
                  title: Text(q.$1, style: const TextStyle(fontSize: 14)),
                  childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
                  expandedCrossAxisAlignment: CrossAxisAlignment.start,
                  children: [Text(q.$2, style: const TextStyle(color: Colors.white70))],
                ),
              ),
            const SizedBox(height: 20),
            FilledButton.icon(
              onPressed: vm.isSending ? null : _write,
              icon: const Icon(Icons.edit_outlined),
              label: const Text('SEND US A MESSAGE'),
            ),
            const SizedBox(height: 20),
            if (vm.isLoading && vm.requests.isEmpty)
              const Center(child: CircularProgressIndicator())
            else if (vm.error != null) ...[
              Text(vm.error!, textAlign: TextAlign.center),
              TextButton(onPressed: _load, child: const Text('Retry')),
            ] else if (vm.requests.isNotEmpty) ...[
              const Text('Your messages', style: TextStyle(fontSize: 16)),
              const SizedBox(height: 8),
              for (final r in vm.requests) _RequestTile(r),
            ],
          ],
        ),
      ),
    );
  }
}

class _Detail extends StatelessWidget {
  final IconData icon;
  final String title;
  final String value;
  final VoidCallback onCopy;

  const _Detail(this.icon, this.title, this.value, this.onCopy);

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: Icon(icon, color: AppColors.gold),
      title: Text(title, style: const TextStyle(color: AppColors.blue, fontSize: 13)),
      subtitle: Text(value, style: const TextStyle(color: Colors.white, fontSize: 14)),
      trailing: const Icon(Icons.copy, size: 18),
      onTap: onCopy,
    );
  }
}

class _RequestTile extends StatelessWidget {
  final SupportRequest request;

  const _RequestTile(this.request);

  @override
  Widget build(BuildContext context) {
    return Card(
      child: ListTile(
        title: Text(request.subject),
        subtitle: Text(
          '${_topics[request.category] ?? request.category} · ${formatDate(request.createdAt)}\n'
          'Request #${request.ticketId}',
        ),
        isThreeLine: true,
        trailing: Chip(label: Text(request.isResolved ? 'ANSWERED' : 'OPEN')),
      ),
    );
  }
}

/// The message form. Owns its text fields.
class _MessageDialog extends StatefulWidget {
  const _MessageDialog();

  @override
  State<_MessageDialog> createState() => _MessageDialogState();
}

class _MessageDialogState extends State<_MessageDialog> {
  final _formKey = GlobalKey<FormState>();
  final _subject = TextEditingController();
  final _message = TextEditingController();
  String _topic = 'GENERAL';

  @override
  void dispose() {
    _subject.dispose();
    _message.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.read<SupportViewModel>();

    return AlertDialog(
      title: const Text('Write to us'),
      content: Form(
        key: _formKey,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              DropdownButtonFormField<String>(
                initialValue: _topic,
                isExpanded: true,
                decoration: const InputDecoration(labelText: 'About'),
                items: [
                  for (final e in _topics.entries)
                    DropdownMenuItem(value: e.key, child: Text(e.value)),
                ],
                onChanged: (t) => setState(() => _topic = t ?? 'GENERAL'),
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _subject,
                maxLength: 80,
                decoration: const InputDecoration(labelText: 'Title'),
                validator: vm.checkSubject,
              ),
              TextFormField(
                controller: _message,
                maxLines: 4,
                maxLength: 1000,
                decoration: const InputDecoration(labelText: 'Your message'),
                validator: vm.checkMessage,
              ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: () {
            if (_formKey.currentState!.validate()) {
              Navigator.pop(context, (_topic, _subject.text.trim(), _message.text.trim()));
            }
          },
          child: const Text('Send'),
        ),
      ],
    );
  }
}
