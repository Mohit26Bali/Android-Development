import 'package:fl_chart/fl_chart.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/analytics.dart';
import '../utils/format.dart';
import '../viewmodels/dashboard_viewmodel.dart';
import '../widgets/empty_state.dart';
import '../widgets/error_retry.dart';
import '../widgets/home_navigation.dart';
import '../widgets/profile_button.dart';

// One slice of whichever chart is showing
class _Slice {
  final String label;
  final double amount;
  final double percent;

  const _Slice(this.label, this.amount, this.percent);
}

// Charts of the spending. "Mine" is about you; "Group" is about everyone.
class AnalyticsScreen extends StatefulWidget {
  const AnalyticsScreen({super.key});

  @override
  State<AnalyticsScreen> createState() => _AnalyticsScreenState();
}

class _AnalyticsScreenState extends State<AnalyticsScreen> {
  bool _group = false; // false: Mine, true: Group
  int _view = 0; // Mine: 0 my share, 1 I paid. Group: 0 paid by, 1 used by

  // One colour per slice; all dark enough for white text on top
  static const _colors = [
    Color(0xFF29218F),
    Color(0xFF0F766E),
    Color(0xFF9A3412),
    Color(0xFF1D4ED8),
    Color(0xFFBE185D),
    Color(0xFF4D7C0F),
  ];
  static const _otherColor = Color(0xFF64748B); // the "Others" slice

  @override
  Widget build(BuildContext context) {
    final data = context.watch<DashboardViewModel>();

    return Scaffold(
      appBar: AppBar(
        leading: const HomeBackButton(),
        title: const Text('Spending'),
        actions: const [ProfileButton()],
      ),
      body: _body(data),
    );
  }

  Widget _body(DashboardViewModel data) {
    final analytics = data.analytics;

    if (data.loading && analytics == null) {
      return const Center(child: CircularProgressIndicator());
    }
    if (data.error != null && analytics == null) {
      return ErrorRetry(message: data.error!, onRetry: data.load);
    }
    if (analytics == null || analytics.total <= 0) {
      return const Center(
        child: EmptyState(
          title: 'No spending yet',
          hint: 'Add an expense and the chart appears here.',
        ),
      );
    }

    final slices = _slicesOf(analytics);
    final total = _totalOf(analytics);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        SegmentedButton<bool>(
          segments: const [
            ButtonSegment(value: false, label: Text('Mine')),
            ButtonSegment(value: true, label: Text('Group')),
          ],
          selected: {_group},
          onSelectionChanged: (choice) => setState(() {
            _group = choice.first;
            _view = 0;
          }),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          children: [
            for (var i = 0; i < 3; i++)
              ChoiceChip(
                label: Text(_chipLabel(i)),
                selected: _view == i,
                onSelected: (_) => setState(() => _view = i),
              ),
          ],
        ),
        const SizedBox(height: 8),
        // says what the chart means, since the pie alone is hard to read
        Text(_caption(total),
            style: TextStyle(
                color: Theme.of(context).colorScheme.onSurfaceVariant)),
        const SizedBox(height: 16),
        if (slices.isEmpty)
          const EmptyState(
            title: 'Nothing here yet',
            hint: 'There is nothing to show for this view.',
          )
        else ...[
          SizedBox(
            height: 240,
            child: Stack(
              alignment: Alignment.center,
              children: [
                PieChart(
                  PieChartData(
                    sectionsSpace: 2,
                    centerSpaceRadius: 64,
                    sections: [
                      for (var i = 0; i < slices.length; i++)
                        PieChartSectionData(
                          value: slices[i].amount,
                          color: _colorOf(slices[i], i),
                          radius: 52,
                          title: '${slices[i].percent.toStringAsFixed(0)}%',
                          titleStyle: const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.bold),
                        ),
                    ],
                  ),
                ),
                // the total sits in the hole of the donut
                Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(_centerLabel()),
                    Text(money(total),
                        style: const TextStyle(
                            fontSize: 18, fontWeight: FontWeight.bold)),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          for (var i = 0; i < slices.length; i++)
            ListTile(
              leading: CircleAvatar(
                  radius: 8, backgroundColor: _colorOf(slices[i], i)),
              title: Text(slices[i].label),
              trailing: Text(
                  '${money(slices[i].amount)} · ${slices[i].percent.toStringAsFixed(1)}%'),
            ),
        ],
      ],
    );
  }

  // The slices for the chosen view
  List<_Slice> _slicesOf(Analytics a) {
    if (_view == 2) {
      // by kind of expense: the group's, or just my share
      final kinds = _group ? a.byCategory : a.myByCategory;
      return [for (final k in kinds) _Slice(k.category.label, k.amount, k.percent)];
    }
    if (_group) {
      final people = _view == 0 ? a.paid : a.used;
      return [
        for (final p in people)
          if (p.amount > 0) _Slice(p.memberName, p.amount, p.percent),
      ];
    }
    final expenses = _view == 0 ? a.myShare : a.myPaid;
    return [for (final e in expenses) _Slice(e.description, e.amount, e.percent)];
  }

  double _totalOf(Analytics a) {
    if (_group) return a.total;
    return _view == 1 ? a.myPaidTotal : a.myShareTotal;
  }

  String _chipLabel(int i) {
    if (i == 2) return 'By category';
    if (_group) return i == 0 ? 'Paid by' : 'Used by';
    return i == 0 ? 'My share' : 'I paid';
  }

  String _centerLabel() {
    if (_group) return 'Group total';
    return _view == 1 ? 'I paid' : 'My share';
  }

  String _caption(double total) {
    if (_view == 2) {
      return _group
          ? 'What the group\'s ${money(total)} was spent on.'
          : 'What your ${money(total)} was spent on.';
    }
    if (_group) {
      return _view == 0
          ? 'Who paid the group\'s ${money(total)}.'
          : 'Who the group\'s ${money(total)} was spent on.';
    }
    return _view == 0
        ? 'Where your ${money(total)} went: what each expense cost you.'
        : 'The expenses you paid, ${money(total)} in all.';
  }

  Color _colorOf(_Slice slice, int index) =>
      slice.label == 'Others' && !_group
          ? _otherColor
          : _colors[index % _colors.length];
}
