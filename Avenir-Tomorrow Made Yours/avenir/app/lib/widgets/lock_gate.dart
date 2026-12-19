import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../screens/lock_screen.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/lock_viewmodel.dart';

/// Wraps the whole app. Shows the lock screen on top while the app is locked,
/// and locks it again whenever the app goes to the background.
class LockGate extends StatefulWidget {
  final Widget child;

  const LockGate({super.key, required this.child});

  @override
  State<LockGate> createState() => _LockGateState();
}

class _LockGateState extends State<LockGate> with WidgetsBindingObserver {
  int _seenLogins = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // "paused" means the app left the screen: the next visit needs the PIN
    if (state == AppLifecycleState.paused) {
      context.read<LockViewModel>().lockNow();
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthViewModel>();
    final lock = context.watch<LockViewModel>();

    // A fresh password login needs no PIN on top
    final freshLogin = auth.loginCount != _seenLogins;
    if (freshLogin) {
      _seenLogins = auth.loginCount;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) context.read<LockViewModel>().release();
      });
    }

    final showLock = auth.user != null && lock.isLocked && !freshLogin;

    return Stack(
      children: [
        widget.child,
        // The gate sits above the app's navigator, which owns the Overlay that
        // text fields need. So the lock brings its own.
        if (showLock)
          Positioned.fill(
            child: Overlay(
              initialEntries: [OverlayEntry(builder: (_) => const LockScreen())],
            ),
          ),
      ],
    );
  }
}
