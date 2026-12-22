import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/queue_token.dart';
import '../utils/app_theme.dart';
import '../utils/format.dart';
import '../viewmodels/queue_viewmodel.dart';
import '../widgets/common.dart';
import '../widgets/ticket.dart';

/// A live walk-in token. While this page is open the app polls every 5 s, so "now serving" rolls forward, the wait shrinks
/// and, when it is the customer's turn, the whole page turns coral and the phone buzzes.
class TokenScreen extends StatefulWidget {
  final int tokenId;
  const TokenScreen({super.key, required this.tokenId});
  @override
  State<TokenScreen> createState() => _TokenScreenState();
}

class _TokenScreenState extends State<TokenScreen> {
  Timer? _poll;
  String? _lastState;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _poll = Timer.periodic(const Duration(seconds: 5), (_) => context.read<QueueViewModel>().load());
  }

  @override
  void dispose() {
    _poll?.cancel();
    super.dispose();
  }

  Future<void> _leave(QueueToken t) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Leave the queue?'),
        content: Text('You will lose token #${t.tokenNumber} at ${t.providerName}. You can take a new one, but it goes to the back of the line.'),
        actionsAlignment: MainAxisAlignment.spaceBetween,
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('STAY')),
          FilledButton(style: FilledButton.styleFrom(backgroundColor: QE.coral, minimumSize: const Size(130, 48)), onPressed: () => Navigator.pop(ctx, true), child: const Text('LEAVE')),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    setState(() => _busy = true);
    final messenger = ScaffoldMessenger.of(context);
    final error = await context.read<QueueViewModel>().cancel(t.id);
    messenger.showSnackBar(SnackBar(content: Text(error ?? 'You left the queue.')));
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<QueueViewModel>().byId(widget.tokenId);
    if (t == null) return Scaffold(appBar: AppBar(), body: const EmptyView(icon: Icons.confirmation_number_outlined, title: 'Token not found', subtitle: 'Tokens reset every day.'));

    // Buzz once when the state flips to "your turn".
    if (_lastState != null && _lastState != 'YOUR_TURN' && t.state == 'YOUR_TURN') HapticFeedback.vibrate();
    _lastState = t.state;

    final turn = t.state == 'YOUR_TURN';
    final (label, color) = switch (t.state) {
      'YOUR_TURN' => ("IT'S YOUR TURN", QE.coral),
      'DONE' => ('SERVED', const Color(0xFF8A86A8)),
      'CANCELLED' => ('LEFT QUEUE', const Color(0xFF8A86A8)),
      _ => ('WAITING', QE.violet),
    };
    // Progress toward your turn: how far "now serving" has travelled toward your number.
    final progress = t.tokenNumber == 0 ? 1.0 : (t.nowServing / t.tokenNumber).clamp(0.0, 1.0);

    return Scaffold(
      backgroundColor: turn ? QE.coral : QE.ink,
      appBar: AppBar(backgroundColor: Colors.transparent, foregroundColor: Colors.white, title: const Text('Queue token')),
      body: AnimatedContainer(
        duration: const Duration(milliseconds: 500),
        decoration: BoxDecoration(gradient: RadialGradient(center: const Alignment(0, -.6), radius: 1.2, colors: [turn ? const Color(0xFFFF9A7D) : const Color(0xFF3A2F8F), turn ? QE.coral : QE.ink])),
        child: ListView(padding: const EdgeInsets.fromLTRB(22, 4, 22, 32), children: [
          Center(child: Text(t.providerName, textAlign: TextAlign.center, style: Theme.of(context).textTheme.titleLarge?.copyWith(color: Colors.white))),
          Center(child: Text('${t.providerCategory.toUpperCase()}  ·  WALK-IN', style: QE.mono(size: 11, color: Colors.white70, spacing: 1.8))),
          const SizedBox(height: 18),
          TicketCard(
            stubHeight: 112,
            top: Padding(
              padding: const EdgeInsets.fromLTRB(22, 22, 22, 8),
              child: Column(children: [
                Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                  Text('YOUR TOKEN', style: QE.mono(size: 11, color: QE.ink.withValues(alpha: .6), spacing: 1.8)),
                  StatusPill(label, color: color),
                ]),
                const SizedBox(height: 6),
                Text('#${t.tokenNumber}', style: const TextStyle(fontFamily: QE.display, fontSize: 96, height: 1.05, color: QE.ink)),
                const SizedBox(height: 12),
                Row(children: [
                  Expanded(child: _Stat('NOW SERVING', child: RollingNumber(t.nowServing, style: const TextStyle(fontFamily: QE.display, fontSize: 26, color: QE.violet)))),
                  Expanded(child: _Stat('AHEAD OF YOU', child: Text('${t.ahead}', style: const TextStyle(fontFamily: QE.display, fontSize: 26, color: QE.ink)))),
                  Expanded(child: _Stat('EST. WAIT', child: Text(t.state == 'WAITING' ? fmtMinutes(t.waitMinutes) : '–', style: const TextStyle(fontFamily: QE.display, fontSize: 26, color: QE.ink)))),
                ]),
                const SizedBox(height: 8),
              ]),
            ),
            stub: Padding(
              padding: const EdgeInsets.fromLTRB(22, 0, 22, 16),
              child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Text('PROGRESS', style: QE.mono(size: 10.5, color: QE.ink.withValues(alpha: .6), spacing: 1.6)),
                  const Spacer(),
                  Text('${t.nowServing} / ${t.tokenNumber}', style: QE.mono(size: 12, color: QE.ink)),
                ]),
                const SizedBox(height: 8),
                TweenAnimationBuilder<double>(
                  tween: Tween(begin: 0, end: progress),
                  duration: const Duration(milliseconds: 700),
                  curve: Curves.easeOutCubic,
                  builder: (_, v, _) => ClipRRect(borderRadius: BorderRadius.circular(8), child: LinearProgressIndicator(value: v, minHeight: 12, color: turn ? QE.coral : QE.violet, backgroundColor: QE.ink.withValues(alpha: .1))),
                ),
                const SizedBox(height: 10),
                Barcode(data: '${t.providerId}-${t.tokenNumber}', height: 22, color: QE.ink.withValues(alpha: .8)),
              ]),
            ),
          ),
          const SizedBox(height: 22),
          if (turn)
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(22)),
              child: const Row(children: [
                PulseDot(color: QE.coral, size: 10),
                SizedBox(width: 8),
                Expanded(child: Text('Please go to the counter now.', style: TextStyle(color: QE.ink, fontWeight: FontWeight.w900, fontSize: 16))),
              ]),
            )
          else if (t.state == 'WAITING')
            Text(
              t.ahead == 0 ? "You're next! Head over to the counter." : 'About ${fmtMinutes(t.waitMinutes)} to go. This page updates live, so no need to refresh.',
              textAlign: TextAlign.center,
              style: const TextStyle(color: Colors.white70, height: 1.4),
            ),
          if (t.state == 'WAITING') ...[
            const SizedBox(height: 18),
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(foregroundColor: Colors.white, side: const BorderSide(color: Colors.white54, width: 1.5)),
              onPressed: _busy ? null : () => _leave(t),
              icon: const Icon(Icons.logout),
              label: const Text('LEAVE QUEUE'),
            ),
          ],
        ]),
      ),
    );
  }
}

class _Stat extends StatelessWidget {
  final String label;
  final Widget child;
  const _Stat(this.label, {required this.child});
  @override
  Widget build(BuildContext context) => Column(children: [
        Text(label, style: QE.mono(size: 9.5, color: QE.ink.withValues(alpha: .55), spacing: 1.2)),
        const SizedBox(height: 4),
        child,
      ]);
}
