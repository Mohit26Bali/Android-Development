import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/category.dart';
import '../models/expense.dart';
import '../models/member.dart';
import '../models/split_type.dart';
import '../utils/app_colors.dart';
import '../utils/category_icon.dart';
import '../utils/format.dart';
import '../viewmodels/add_expense_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/dashboard_viewmodel.dart';
import '../widgets/member_avatar.dart';

class AddExpenseScreen extends StatefulWidget {
  // Pass an expense to change it; leave it out to add a new one
  final Expense? editing;

  const AddExpenseScreen({super.key, this.editing});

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
    // changing an expense starts with its description and amount filled in
    _description.text = widget.editing?.description ?? '';
    _amount.text = widget.editing?.amount.toStringAsFixed(2) ?? '';
    // Reset the form: you are the payer and everyone takes part. This runs
    // BEFORE the first draw, so the boxes never show the last form's numbers.
    context.read<AddExpenseViewModel>().start(
          context.read<DashboardViewModel>().members,
          context.read<AuthViewModel>().user!.memberId,
          editing: widget.editing,
        );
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

  // One row per person, to type how much they pay
  Widget _numberRows(AddExpenseViewModel form, List<Member> members) {
    final total = double.tryParse(_amount.text.trim()) ?? 0;
    final chosen = [
      for (final member in members)
        if (form.participantIds.contains(member.id)) member,
    ];

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.softPurple,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Type each person\'s amount',
              style: TextStyle(
                  fontWeight: FontWeight.bold, color: AppColors.primary)),
          for (final member in chosen)
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: MemberAvatar(memberId: member.id, name: member.name),
              title: Text(member.name),
              trailing: SizedBox(
                width: 110,
                child: TextFormField(
                  key: ValueKey('amount-${member.id}'),
                  keyboardType:
                      const TextInputType.numberWithOptions(decimal: true),
                  initialValue: form.values[member.id],
                  onChanged: (text) => form.setValue(member.id, text),
                  decoration: const InputDecoration(
                    isDense: true,
                    prefixText: '₹ ',
                  ),
                ),
              ),
            ),
          Text(_summary(form, total),
              style: const TextStyle(color: AppColors.textSecondary)),
        ],
      ),
    );
  }

  // How the typed amounts stand against the total
  String _summary(AddExpenseViewModel form, double total) {
    final typed = form.valuesTotal;
    final left = total - typed;

    return (left * 100).round() == 0
        ? 'All ${money(total)} is shared out'
        : left > 0
            ? '${money(typed)} of ${money(total)} · ${money(left)} left'
            : '${money(typed)} is ${money(-left)} more than ${money(total)}';
  }

  String _nameOf(List<Member> members, int? id) {
    for (final member in members) {
      if (member.id == id) return member.name;
    }
    return 'The payer';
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
        title: Text(widget.editing == null ? 'Add expense' : 'Edit expense'),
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
                // the category follows what is typed, until you choose one
                onChanged: form.suggestCategory,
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
              // what it was for; suggested from the description, and changeable
              Wrap(
                spacing: 8,
                runSpacing: 4,
                children: [
                  for (final kind in Category.values)
                    ChoiceChip(
                      avatar: Icon(iconOf(kind), size: 18),
                      label: Text(kind.label),
                      selected: form.category == kind,
                      onSelected: (_) => form.setCategory(kind),
                    ),
                ],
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
                // the payer of an existing expense cannot be changed
                onChanged: widget.editing != null
                    ? null
                    : (id) {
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
              // Step 1: who is in it
              Row(
                children: [
                  const Expanded(
                    child: Text(
                      'Split between',
                      style:
                          TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                    ),
                  ),
                  Text(
                    '${form.participantIds.length} of ${members.length} people',
                    style: TextStyle(
                        color: Theme.of(context).colorScheme.onSurfaceVariant),
                  ),
                ],
              ),
              Text(
                'Tap a name to add or remove them.',
                style: TextStyle(
                    color: Theme.of(context).colorScheme.onSurfaceVariant),
              ),
              const SizedBox(height: 8),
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
              const SizedBox(height: 16),
              // Step 2: how the amount is divided between them
              const Text(
                'How to divide it',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 8),
              SegmentedButton<SplitType>(
                segments: [
                  // the two ways people use: the same for all, or an amount each
                  for (final type in const [SplitType.equal, SplitType.exact])
                    ButtonSegment(value: type, label: Text(type.label)),
                ],
                selected: {form.splitType},
                onSelectionChanged: (choice) =>
                    form.setSplitType(choice.first),
              ),
              const SizedBox(height: 4),
              // one line saying what the chosen way means
              Text(
                form.splitType.explanation,
                style: TextStyle(
                    color: Theme.of(context).colorScheme.onSurfaceVariant),
              ),
              const SizedBox(height: 12),
              if (form.splitType == SplitType.equal)
                _splitPreview(each, form.participantIds.length)
              else
                _numberRows(form, members),
              // The payer need not take part (for example, treating friends)
              if (form.participantIds.length >= 2 &&
                  !form.participantIds.contains(form.paidByMemberId))
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(
                    '${_nameOf(members, form.paidByMemberId)} paid but is not '
                    'sharing this expense, so gets all of it back.',
                    style: TextStyle(
                        color: Theme.of(context).colorScheme.onSurfaceVariant),
                  ),
                ),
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
                child: Text(form.saving
                    ? 'Saving...'
                    : widget.editing == null
                        ? 'Save expense'
                        : 'Save changes'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
