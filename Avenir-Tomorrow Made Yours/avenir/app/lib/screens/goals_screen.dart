import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/goal.dart';
import '../theme.dart';
import '../utils/format.dart';
import '../viewmodels/account_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/goal_viewmodel.dart';

const _categories = {
  'TRAVEL': ('Travel', Icons.flight_takeoff),
  'EMERGENCY': ('Emergency fund', Icons.health_and_safety_outlined),
  'GADGET': ('Gadget', Icons.devices_other),
  'HOME': ('Home', Icons.home_outlined),
  'EDUCATION': ('Education', Icons.school_outlined),
  'OTHER': ('Other', Icons.savings_outlined),
};

/// Savings goals: set money aside for something and watch it fill up.
class GoalsScreen extends StatefulWidget {
  const GoalsScreen({super.key});

  @override
  State<GoalsScreen> createState() => _GoalsScreenState();
}

class _GoalsScreenState extends State<GoalsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    if (!mounted) return;
    final vm = context.read<GoalViewModel>();
    final auth = context.read<AuthViewModel>();
    final navigator = Navigator.of(context);

    await vm.load();
    if (vm.sessionExpired) {
      navigator.popUntil((route) => route.isFirst);
      await auth.logout();
    }
  }

  void _say(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> _create() async {
    final result = await showDialog<(String, String, String, DateTime?)>(
      context: context,
      builder: (_) => const _NewGoalDialog(),
    );
    if (result == null || !mounted) return;

    final failure = await context.read<GoalViewModel>().create(
      result.$1,
      result.$2,
      result.$3,
      result.$4,
    );
    if (!mounted) return;
    _say(failure ?? 'Goal created');
  }

  // Put money in (from an account) or take it back out (needs the password)
  Future<void> _move(Goal goal, {required bool withdraw}) async {
    final result = await showDialog<(int, String, String)>(
      context: context,
      builder: (_) => _MoveDialog(goal: goal, withdraw: withdraw),
    );
    if (result == null || !mounted) return;

    final vm = context.read<GoalViewModel>();
    final accounts = context.read<AccountViewModel>();
    final failure = withdraw
        ? await vm.withdraw(goal, result.$1, result.$2, result.$3)
        : await vm.add(goal, result.$1, result.$2);
    if (failure == null) await accounts.loadAccounts();
    if (!mounted) return;
    _say(failure ?? (withdraw ? 'Money taken out' : 'Money saved'));
  }

  Future<void> _delete(Goal goal) async {
    final sure = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Delete this goal?'),
        content: Text('"${goal.name}" will be removed.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Keep it'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (sure != true || !mounted) return;

    final failure = await context.read<GoalViewModel>().delete(goal);
    if (!mounted) return;
    _say(failure ?? 'Goal deleted');
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<GoalViewModel>();

    return Scaffold(
      appBar: AppBar(title: const Text('Savings Goals')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: vm.isBusy ? null : _create,
        icon: const Icon(Icons.add),
        label: const Text('New goal'),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(12, 12, 12, 90),
          children: [
            if (vm.isLoading && vm.goals.isEmpty)
              const Center(child: CircularProgressIndicator())
            else if (vm.error != null) ...[
              Text(vm.error!, textAlign: TextAlign.center),
              TextButton(onPressed: _load, child: const Text('Retry')),
            ] else if (vm.goals.isEmpty)
              const Padding(
                padding: EdgeInsets.all(32),
                child: Text(
                  'No goals yet.\nSave for a trip, a gadget or a rainy day.',
                  textAlign: TextAlign.center,
                ),
              ),
            for (final goal in vm.goals)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(
                            (_categories[goal.category] ?? _categories['OTHER']!).$2,
                            color: AppColors.gold,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              goal.name,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 17,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                          if (goal.reached)
                            const Chip(label: Text('REACHED'))
                          else
                            IconButton(
                              tooltip: 'Delete goal',
                              icon: const Icon(Icons.delete_outline),
                              onPressed: () => _delete(goal),
                            ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      LinearProgressIndicator(
                        value: goal.fraction,
                        minHeight: 10,
                        borderRadius: BorderRadius.circular(5),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        '${formatMoney(goal.saved)} of ${formatMoney(goal.target)}'
                        '${goal.deadline == null ? '' : ' · by ${formatDay(goal.deadline!)} ${goal.deadline!.year}'}',
                        style: const TextStyle(fontSize: 12),
                      ),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          if (goal.saved > 0)
                            TextButton(
                              onPressed: vm.isBusy ? null : () => _move(goal, withdraw: true),
                              child: const Text('Take out'),
                            ),
                          FilledButton.tonal(
                            style: FilledButton.styleFrom(minimumSize: const Size(0, 40)),
                            onPressed: vm.isBusy ? null : () => _move(goal, withdraw: false),
                            child: const Text('Add money'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// The new-goal form. Owns its text fields.
class _NewGoalDialog extends StatefulWidget {
  const _NewGoalDialog();

  @override
  State<_NewGoalDialog> createState() => _NewGoalDialogState();
}

class _NewGoalDialogState extends State<_NewGoalDialog> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _target = TextEditingController();
  String _category = 'TRAVEL';
  DateTime? _deadline;

  @override
  void dispose() {
    _name.dispose();
    _target.dispose();
    super.dispose();
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      firstDate: now.add(const Duration(days: 1)),
      lastDate: now.add(const Duration(days: 3650)),
      initialDate: _deadline ?? now.add(const Duration(days: 90)),
    );
    if (picked != null) setState(() => _deadline = picked);
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.read<GoalViewModel>();

    return AlertDialog(
      title: const Text('New savings goal'),
      content: Form(
        key: _formKey,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextFormField(
                controller: _name,
                maxLength: 40,
                textCapitalization: TextCapitalization.sentences,
                decoration: const InputDecoration(labelText: 'What are you saving for?'),
                validator: (v) =>
                    v == null || v.trim().isEmpty ? 'Give the goal a name' : null,
              ),
              DropdownButtonFormField<String>(
                initialValue: _category,
                isExpanded: true,
                decoration: const InputDecoration(labelText: 'Type'),
                items: [
                  for (final e in _categories.entries)
                    DropdownMenuItem(value: e.key, child: Text(e.value.$1)),
                ],
                onChanged: (c) => setState(() => _category = c ?? 'OTHER'),
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _target,
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                decoration: const InputDecoration(
                  labelText: 'Target amount',
                  prefixText: '€ ',
                ),
                validator: (v) => vm.checkAmount(v),
              ),
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton.icon(
                  onPressed: _pickDate,
                  icon: const Icon(Icons.event),
                  label: Text(
                    _deadline == null
                        ? 'Add a deadline (optional)'
                        : 'By ${formatDay(_deadline!)} ${_deadline!.year}',
                  ),
                ),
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
              Navigator.pop(context, (
                _name.text.trim(),
                _category,
                _target.text.trim(),
                _deadline,
              ));
            }
          },
          child: const Text('Create'),
        ),
      ],
    );
  }
}

/// Add money to a goal, or take it back out. Owns its text fields.
class _MoveDialog extends StatefulWidget {
  final Goal goal;
  final bool withdraw;

  const _MoveDialog({required this.goal, required this.withdraw});

  @override
  State<_MoveDialog> createState() => _MoveDialogState();
}

class _MoveDialogState extends State<_MoveDialog> {
  final _formKey = GlobalKey<FormState>();
  final _amount = TextEditingController();
  final _password = TextEditingController();
  int? _accountId;

  @override
  void initState() {
    super.initState();
    final active = context.read<AccountViewModel>().activeAccounts;
    _accountId = active.isEmpty ? null : active.first.accountId;
  }

  @override
  void dispose() {
    _amount.dispose();
    _password.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.read<GoalViewModel>();
    final accounts = context.read<AccountViewModel>();

    return AlertDialog(
      title: Text(widget.withdraw ? 'Take money out' : 'Add money'),
      content: Form(
        key: _formKey,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              DropdownButtonFormField<int>(
                initialValue: _accountId,
                isExpanded: true,
                decoration: InputDecoration(
                  labelText: widget.withdraw ? 'Into account' : 'From account',
                ),
                items: [
                  for (final a in accounts.activeAccounts)
                    DropdownMenuItem(
                      value: a.accountId,
                      child: Text(
                        '${maskAccountNumber(a.accountNumber)}  ${formatMoney(a.balance)}',
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                ],
                onChanged: (id) => setState(() => _accountId = id),
                validator: (id) => id == null ? 'Choose an account' : null,
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _amount,
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                decoration: const InputDecoration(
                  labelText: 'Amount',
                  prefixText: '€ ',
                ),
                validator: (v) => vm.checkAmount(
                  v,
                  most: widget.withdraw
                      ? widget.goal.saved
                      : accounts.accountById(_accountId)?.balance,
                ),
              ),
              if (widget.withdraw) ...[
                const SizedBox(height: 12),
                TextFormField(
                  controller: _password,
                  obscureText: true,
                  decoration: const InputDecoration(labelText: 'Your password'),
                  validator: (v) =>
                      v == null || v.isEmpty ? 'Enter your password' : null,
                ),
              ],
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
              Navigator.pop(context, (_accountId!, _amount.text.trim(), _password.text));
            }
          },
          child: Text(widget.withdraw ? 'Take out' : 'Save'),
        ),
      ],
    );
  }
}
