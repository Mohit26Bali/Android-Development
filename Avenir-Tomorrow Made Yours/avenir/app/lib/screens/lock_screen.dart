import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../main.dart' show navigatorKey;
import '../theme.dart';
import '../viewmodels/account_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/lock_viewmodel.dart';

/// Covers the app until the 4 digit PIN is typed. Five wrong PINs sign out.
class LockScreen extends StatefulWidget {
  const LockScreen({super.key});

  @override
  State<LockScreen> createState() => _LockScreenState();
}

class _LockScreenState extends State<LockScreen> {
  final _pin = TextEditingController();
  String? _error;

  @override
  void dispose() {
    _pin.dispose();
    super.dispose();
  }

  Future<void> _submit(String value) async {
    if (value.length != 4) return;
    final lock = context.read<LockViewModel>();
    final auth = context.read<AuthViewModel>();
    final accounts = context.read<AccountViewModel>();

    final ok = await lock.unlock(value);
    if (ok || !mounted) return;

    _pin.clear();
    if (lock.tooMany) {
      // Too many guesses: sign out, so the password is needed
      navigatorKey.currentState?.popUntil((route) => route.isFirst);
      accounts.clear();
      lock.reset();
      await auth.logout();
      return;
    }
    setState(() {
      _error = 'Wrong PIN. ${LockViewModel.maxTries - lock.failures} tries left';
    });
  }

  Future<void> _signOut() async {
    final lock = context.read<LockViewModel>();
    navigatorKey.currentState?.popUntil((route) => route.isFirst);
    context.read<AccountViewModel>().clear();
    lock.reset();
    await context.read<AuthViewModel>().logout();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(32),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.lock_outline, size: 56, color: AppColors.gold),
                const SizedBox(height: 16),
                const Text(
                  'Enter your PIN',
                  style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 24),
                SizedBox(
                  width: 180,
                  child: TextField(
                    controller: _pin,
                    autofocus: true,
                    obscureText: true,
                    textAlign: TextAlign.center,
                    keyboardType: TextInputType.number,
                    maxLength: 4,
                    inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                    style: const TextStyle(fontSize: 28, letterSpacing: 12),
                    decoration: const InputDecoration(counterText: ''),
                    onChanged: _submit,
                  ),
                ),
                if (_error != null)
                  Padding(
                    padding: const EdgeInsets.only(top: 12),
                    child: Text(
                      _error!,
                      style: const TextStyle(color: Colors.redAccent),
                    ),
                  ),
                const SizedBox(height: 24),
                TextButton(
                  onPressed: _signOut,
                  child: const Text('Forgot PIN? Sign out'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
