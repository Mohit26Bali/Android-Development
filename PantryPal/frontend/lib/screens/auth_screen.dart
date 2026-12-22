import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../utils/validators.dart';
import '../viewmodels/auth_form_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import 'server_dialog.dart';

/// One screen for both "Sign in" and "Create account" (the card morphs between them).
/// The screen only draws and animates; the rules, the busy flag and the error messages live in [AuthFormViewModel].
class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});
  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> with SingleTickerProviderStateMixin {
  // Text controllers are pure UI state (what is typed); the view model receives the values on submit.
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  late final AnimationController _shake = AnimationController(vsync: this, duration: const Duration(milliseconds: 450));

  @override
  void dispose() {
    _shake.dispose();
    _name.dispose();
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final ok = await context.read<AuthFormViewModel>().submit(name: _name.text, email: _email.text, password: _password.text);
    if (ok) {
      HapticFeedback.mediumImpact();
    } else {
      HapticFeedback.heavyImpact();
      _shake.forward(from: 0);
    }
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final form = context.watch<AuthFormViewModel>();
    final expired = context.watch<AuthViewModel>().sessionExpired;
    final register = form.registerMode;

    return Scaffold(
      body: Stack(fit: StackFit.expand, children: [
        Image.asset('assets/images/hero.jpg', fit: BoxFit.cover),
        const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x99000000), Color(0xE6000000)]))),
        SafeArea(
          child: Stack(children: [
            Align(
              alignment: Alignment.topRight,
              child: IconButton(tooltip: 'Server address', icon: const Icon(Icons.settings_ethernet, color: Colors.white), onPressed: () => showServerDialog(context)),
            ),
            Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(20),
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  TweenAnimationBuilder<double>(
                    tween: Tween(begin: 0, end: 1),
                    duration: const Duration(milliseconds: 700),
                    curve: Curves.elasticOut,
                    builder: (_, t, child) => Transform.scale(scale: .6 + .4 * t, child: Opacity(opacity: t.clamp(0, 1), child: child)),
                    child: Image.asset('assets/branding/logo_symbol.png', height: 104),
                  ),
                  const SizedBox(height: 14),
                  Text('PantryPal', style: tt.displaySmall?.copyWith(color: Colors.white, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 4),
                  const Text('Waste less. Cook more.', style: TextStyle(color: Colors.white70)),
                  const SizedBox(height: 24),
                  AnimatedBuilder(
                    animation: _shake,
                    builder: (_, child) => Transform.translate(offset: Offset(math.sin(_shake.value * math.pi * 6) * 10 * (1 - _shake.value), 0), child: child),
                    child: Card(
                      color: cs.surface.withValues(alpha: .96),
                      child: Padding(
                        padding: const EdgeInsets.all(20),
                        child: AnimatedSize(
                          duration: const Duration(milliseconds: 250),
                          curve: Curves.easeOut,
                          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                            Text(register ? 'Create your account' : 'Welcome back', style: tt.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
                            const SizedBox(height: 16),
                            if (expired && form.banner == null) _Banner('Your session expired. Please sign in again.', cs.tertiaryContainer, cs.onTertiaryContainer, Icons.lock_clock),
                            if (form.banner != null) _Banner(form.banner!, cs.errorContainer, cs.onErrorContainer, Icons.error_outline),
                            if (register) ...[
                              TextField(
                                controller: _name,
                                textCapitalization: TextCapitalization.words,
                                autofillHints: const [AutofillHints.name],
                                textInputAction: TextInputAction.next,
                                decoration: InputDecoration(labelText: 'Full name', prefixIcon: const Icon(Icons.person_outline), errorText: form.errorFor('name')),
                              ),
                              const SizedBox(height: 12),
                            ],
                            TextField(
                              controller: _email,
                              keyboardType: TextInputType.emailAddress,
                              autofillHints: const [AutofillHints.email],
                              autocorrect: false,
                              textInputAction: TextInputAction.next,
                              decoration: InputDecoration(labelText: 'Email', prefixIcon: const Icon(Icons.mail_outline), errorText: form.errorFor('email')),
                            ),
                            const SizedBox(height: 12),
                            TextField(
                              controller: _password,
                              obscureText: form.hidePassword,
                              autofillHints: const [AutofillHints.password],
                              textInputAction: TextInputAction.done,
                              onChanged: (_) => setState(() {}), // refreshes the strength meter
                              onSubmitted: (_) => _submit(),
                              decoration: InputDecoration(
                                labelText: 'Password',
                                prefixIcon: const Icon(Icons.lock_outline),
                                errorText: form.errorFor('password'),
                                suffixIcon: IconButton(tooltip: 'Show or hide password', icon: Icon(form.hidePassword ? Icons.visibility_outlined : Icons.visibility_off_outlined), onPressed: form.toggleHidePassword),
                              ),
                            ),
                            if (register) _StrengthMeter(passwordStrength(_password.text)),
                            const SizedBox(height: 20),
                            FilledButton(
                              onPressed: form.busy ? null : _submit,
                              style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(54)),
                              child: form.busy ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5)) : Text(register ? 'Create account' : 'Sign in'),
                            ),
                            TextButton(
                              onPressed: form.busy ? null : form.toggleMode,
                              child: Text(register ? 'Already have an account? Sign in' : 'New here? Create an account'),
                            ),
                          ]),
                        ),
                      ),
                    ),
                  ),
                ]),
              ),
            ),
          ]),
        ),
      ]),
    );
  }
}

class _Banner extends StatelessWidget {
  final String text;
  final Color bg, fg;
  final IconData icon;
  const _Banner(this.text, this.bg, this.fg, this.icon);
  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(12)),
        child: Row(children: [Icon(icon, color: fg, size: 20), const SizedBox(width: 10), Expanded(child: Text(text, style: TextStyle(color: fg)))]),
      );
}

/// Animated bar + label for a 0-4 strength score (computed by utils/validators.dart).
class _StrengthMeter extends StatelessWidget {
  final int score;
  const _StrengthMeter(this.score);
  @override
  Widget build(BuildContext context) {
    final colors = [Colors.grey, Colors.red, Colors.orange, Colors.lightGreen, Colors.green];
    final labels = ['', 'Weak', 'Okay', 'Good', 'Strong'];
    return Padding(
      padding: const EdgeInsets.only(top: 10),
      child: Row(children: [
        Expanded(
          child: TweenAnimationBuilder<double>(
            tween: Tween(begin: 0, end: score / 4),
            duration: const Duration(milliseconds: 300),
            builder: (_, v, _) => ClipRRect(borderRadius: BorderRadius.circular(6), child: LinearProgressIndicator(value: v, minHeight: 6, color: colors[score], backgroundColor: Colors.black12)),
          ),
        ),
        const SizedBox(width: 10),
        SizedBox(width: 48, child: Text(labels[score], style: TextStyle(color: colors[score], fontWeight: FontWeight.w600, fontSize: 12))),
      ]),
    );
  }
}
