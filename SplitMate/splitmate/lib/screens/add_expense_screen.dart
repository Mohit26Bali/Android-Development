import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../utils/app_colors.dart';
import '../utils/format.dart';
import '../viewmodels/add_expense_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/dashboard_viewmodel.dart';
import '../widgets/member_avatar.dart';

class AddExpenseScreen extends StatefulWidget {
  const AddExpenseScreen({super.key});

  @override
  State<AddExpenseScreen> createState() => _AddExpenseScreenState();
}

class _AddExpenseScreenState extends State<AddExpenseScreen> {
  final _formKey = GlobalKey<FormState>();
  final _description = TextEditingController();
  final _amount = TextEditingController();

  @override
  void initState() {
    super.initState();
    // Reset the form: you are the payer and everyone takes part
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<AddExpenseViewModel>().start(
            context.read<DashboardViewModel>().members,
            context.read<AuthViewModel>().user!.memberId,
          );
    });
  }

  @override
  void dispose() {
    _description.dispose();
    _amount.dispose();
    super.dispose();
  }

  Future<void> _pickDate(AddExpenseViewModel form) async {
    final picked = await showDatePicker(
      context: context,
      initialDate: form.date,
      firstDate: DateTime(2020),
      lastDate: DateTime.now(),
    );
    // null means the dialog was cancelled
    if (picked != null) form.setDate(picked);
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;

    final saved = await context
        .read<AddExpenseViewModel>()
        .save(_description.text, _amount.text);

    // The screen may have been closed while we were waiting
    if (saved != null && mounted) {
      // hand the saved expense back to the dashboard
      Navigator.pop(context, saved);
    }
  }

  // "₹250.00 each", worked out as the user types (the backend does the real split)
  String? _eachShare(int people) {
    final amount = double.tryParse(_amount.text.trim());
    if (amount == null || amount <= 0 || people < 2) return null;

    final paise = (amount * 100).round();
    final low = money((paise ~/ people) / 100);
    if (paise % people == 0) return '$low each';
    return '$low to ${money((paise ~/ people + 1) / 100)} each';
  }

  // The per-person amount, large enough to spot at a glance
  Widget _splitPreview(String? each, int people) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.softPurple,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        children: [
          Text(
            each ?? (people < 2 ? 'Choose at least two people' : 'Enter an amount'),
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: each == null ? 16 : 24,
              fontWeight: FontWeight.bold,
              color: AppColors.primary,
            ),
          ),
          if (each != null)
            Text('Preview for $people people. Exact shares are set on saving.',
                textAlign: TextAlign.center,
                style: const TextStyle(color: AppColors.textSecondary)),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final form = context.watch<AddExpenseViewModel>();
    final members = context.watch<DashboardViewModel>().members;
    final each = _eachShare(form.participantIds.length);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Add expense'),
      ),
      body: Form(
        key: _formKey,
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              TextFormField(
                controller: _description,
                decoration: const InputDecoration(
                  labelText: 'Description',
                  border: OutlineInputBorder(),
                ),
                validator: form.checkDescription,
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _amount,
                keyboardType:
                    const TextInputType.numberWithOptions(decimal: true),
                decoration: const InputDecoration(
                  labelText: 'Amount',
                  prefixText: '₹ ',
                  border: OutlineInputBorder(),
                ),
                validator: form.checkAmount,
                // redraw so the share preview follows what is typed
                onChanged: (_) => setState(() {}),
              ),
              const SizedBox(height: 16),
              DropdownButtonFormField<int>(
                // A new key makes the dropdown show the value set by start()
                key: ValueKey(form.paidByMemberId),
                initialValue: form.paidByMemberId,
                decoration: const InputDecoration(
                  labelText: 'Paid by',
                  border: OutlineInputBorder(),
                ),
                items: [
                  for (final member in members)
                    DropdownMenuItem(
                        value: member.id, child: Text(member.name)),
                ],
                onChanged: (id) {
                  if (id != null) form.setPayer(id);
                },
              ),
              const SizedBox(height: 8),
              ListTile(
                leading: const Icon(Icons.calendar_today),
                title: Text(shortDate(form.date)),
                trailing: const Text('Change'),
                onTap: () => _pickDate(form),
              ),
              const Divider(),
              const Text(
                'Split equally between',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 8),
              // Tap a chip to add or remove someone
              Wrap(
                spacing: 8,
                runSpacing: 4,
                children: [
                  for (final member in members)
                    FilterChip(
                      avatar: MemberAvatar(
                          memberId: member.id, name: member.name),
                      label: Text(member.name),
                      selected: form.participantIds.contains(member.id),
                      onSelected: (_) => form.toggleParticipant(member.id),
                    ),
                ],
              ),
              const SizedBox(height: 8),
              _splitPreview(each, form.participantIds.length),
              if (form.error != null)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: Text(
                    form.error!,
                    style: TextStyle(color: Theme.of(context).colorScheme.error),
                  ),
                ),
              const SizedBox(height: 8),
              FilledButton(
                onPressed: form.saving ? null : _save,
                child: Text(form.saving ? 'Saving...' : 'Save expense'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
