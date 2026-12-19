import 'package:fl_chart/fl_chart.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/insights.dart';
import '../theme.dart';
import '../utils/format.dart';
import '../viewmodels/insights_viewmodel.dart';
import '../widgets/profile_button.dart';

/// Where the money came from and went, over the last six months.
class InsightsScreen extends StatefulWidget {
  const InsightsScreen({super.key});

  @override
  State<InsightsScreen> createState() => _InsightsScreenState();
}

class _InsightsScreenState extends State<InsightsScreen> {
  static const _sliceColors = [
    AppColors.gold,
    AppColors.blue,
    Color(0xFFB57BFF),
    Color(0xFFFF8A65),
    Color(0xFF4DD0E1),
  ];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) context.read<InsightsViewModel>().load();
    });
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<InsightsViewModel>();
    final data = vm.insights;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Insights'),
        actions: const [ProfileButton()],
      ),
      body: RefreshIndicator(
        onRefresh: vm.load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            if (vm.isLoading && data == null)
              const Center(child: CircularProgressIndicator())
            else if (vm.error != null) ...[
              Text(vm.error!, textAlign: TextAlign.center),
              TextButton(onPressed: vm.load, child: const Text('Retry')),
            ] else if (data != null && data.isEmpty)
              const Padding(
                padding: EdgeInsets.all(32),
                child: Text(
                  'No activity yet.\nCharts appear once you send or receive money.',
                  textAlign: TextAlign.center,
                ),
              )
            else if (data != null) ..._content(data),
          ],
        ),
      ),
    );
  }

  List<Widget> _content(Insights data) {
    return [
      Row(
        children: [
          Expanded(
            child: _Summary('In this month', data.thisMonthIn, AppColors.success),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: _Summary('Out this month', data.thisMonthOut, AppColors.danger),
          ),
        ],
      ),
      const SizedBox(height: 20),
      const Text('Last 6 months', style: TextStyle(fontSize: 16)),
      const SizedBox(height: 12),
      SizedBox(height: 200, child: _Bars(data.months)),
      const SizedBox(height: 8),
      const Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          _Dot(AppColors.success, 'Money in'),
          SizedBox(width: 16),
          _Dot(AppColors.danger, 'Money out'),
        ],
      ),
      if (data.outBreakdown.isNotEmpty) ...[
        const SizedBox(height: 28),
        const Text('Where your money went', style: TextStyle(fontSize: 16)),
        const SizedBox(height: 12),
        SizedBox(
          height: 180,
          child: PieChart(
            PieChartData(
              sectionsSpace: 2,
              centerSpaceRadius: 36,
              sections: [
                for (var i = 0; i < data.outBreakdown.length; i++)
                  PieChartSectionData(
                    value: data.outBreakdown[i].amount,
                    color: _sliceColors[i % _sliceColors.length],
                    radius: 56,
                    showTitle: false,
                  ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        for (var i = 0; i < data.outBreakdown.length; i++)
          _LegendRow(
            _sliceColors[i % _sliceColors.length],
            data.outBreakdown[i].label,
            data.outBreakdown[i].amount,
          ),
      ],
      if (data.topRecipients.isNotEmpty) ...[
        const SizedBox(height: 28),
        const Text('Top recipients', style: TextStyle(fontSize: 16)),
        const SizedBox(height: 8),
        for (final r in data.topRecipients)
          Card(
            child: ListTile(
              leading: CircleAvatar(child: Text(initials(r.label))),
              title: Text(r.label),
              trailing: Text(
                formatMoney(r.amount),
                style: const TextStyle(fontWeight: FontWeight.bold),
              ),
            ),
          ),
      ],
    ];
  }
}

class _Summary extends StatelessWidget {
  final String label;
  final double amount;
  final Color color;

  const _Summary(this.label, this.amount, this.color);

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: const TextStyle(fontSize: 12)),
            const SizedBox(height: 6),
            FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(
                formatMoney(amount),
                style: TextStyle(
                  color: color,
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Money in and out for each month, side by side.
class _Bars extends StatelessWidget {
  final List<MonthTotal> months;

  const _Bars(this.months);

  @override
  Widget build(BuildContext context) {
    return BarChart(
      BarChartData(
        gridData: const FlGridData(show: false),
        borderData: FlBorderData(show: false),
        barTouchData: BarTouchData(enabled: false),
        titlesData: FlTitlesData(
          leftTitles: const AxisTitles(),
          topTitles: const AxisTitles(),
          rightTitles: const AxisTitles(),
          bottomTitles: AxisTitles(
            sideTitles: SideTitles(
              showTitles: true,
              getTitlesWidget: (value, meta) {
                final index = value.toInt();
                if (index < 0 || index >= months.length) {
                  return const SizedBox.shrink();
                }
                final date = DateTime.parse('${months[index].month}-01');
                return Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Text(
                    DateFormat('MMM').format(date),
                    style: const TextStyle(fontSize: 11),
                  ),
                );
              },
            ),
          ),
        ),
        barGroups: [
          for (var i = 0; i < months.length; i++)
            BarChartGroupData(
              x: i,
              barRods: [
                BarChartRodData(
                  toY: months[i].moneyIn,
                  color: AppColors.success,
                  width: 10,
                  borderRadius: BorderRadius.circular(3),
                ),
                BarChartRodData(
                  toY: months[i].moneyOut,
                  color: AppColors.danger,
                  width: 10,
                  borderRadius: BorderRadius.circular(3),
                ),
              ],
            ),
        ],
      ),
    );
  }
}

class _Dot extends StatelessWidget {
  final Color color;
  final String label;

  const _Dot(this.color, this.label);

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(Icons.circle, size: 10, color: color),
        const SizedBox(width: 6),
        Text(label, style: const TextStyle(fontSize: 12)),
      ],
    );
  }
}

class _LegendRow extends StatelessWidget {
  final Color color;
  final String label;
  final double amount;

  const _LegendRow(this.color, this.label, this.amount);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Icon(Icons.circle, size: 12, color: color),
          const SizedBox(width: 8),
          Expanded(child: Text(label)),
          Text(formatMoney(amount)),
        ],
      ),
    );
  }
}
