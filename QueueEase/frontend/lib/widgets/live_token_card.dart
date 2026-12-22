import 'press_scale.dart';
import 'package:material_ui/material_ui.dart';
import '../models/queue_token.dart';
import '../utils/format.dart';
import '../screens/token_screen.dart';
import '../utils/app_theme.dart';
import 'common.dart';

/// A dark card for a live walk-in token: big number, "now serving" that rolls as the counter moves, and people ahead.
/// It turns coral when it is the customer's turn.
class LiveTokenCard extends StatelessWidget {
  final QueueToken token;
  const LiveTokenCard(this.token, {super.key});

  @override
  Widget build(BuildContext context) {
    final t = token;
    final turn = t.state == 'YOUR_TURN';
    return PressScale(
      onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => TokenScreen(tokenId: t.id))),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          gradient: LinearGradient(colors: turn ? [QE.coral, const Color(0xFFFF8F6B)] : [QE.inkSoft, QE.inkCard]),
          borderRadius: BorderRadius.circular(24),
          border: Border.all(color: Colors.white.withValues(alpha: .1)),
        ),
        child: Row(children: [
          Container(
            width: 64, height: 64,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: Colors.white.withValues(alpha: .14), borderRadius: BorderRadius.circular(18)),
            child: Text('#${t.tokenNumber}', style: const TextStyle(fontFamily: QE.display, fontSize: 24, color: Colors.white)),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(t.providerName, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 16)),
              const SizedBox(height: 3),
              Text(turn ? "IT'S YOUR TURN!" : '${t.ahead} ahead · ~${fmtMinutes(t.waitMinutes)}', style: QE.mono(size: 12, color: Colors.white70, spacing: .4)),
            ]),
          ),
          Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
            Text('SERVING', style: QE.mono(size: 9, color: Colors.white54, spacing: 1.4)),
            RollingNumber(t.nowServing, style: const TextStyle(fontFamily: QE.display, fontSize: 26, color: Colors.white)),
          ]),
        ]),
      ),
    );
  }
}
