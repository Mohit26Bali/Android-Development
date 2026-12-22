import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../utils/app_theme.dart';
import '../utils/validators.dart';
import '../viewmodels/auth_form_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../widgets/ticket.dart';
import 'server_dialog.dart';

/// One screen for "Sign in" and "Create account". A dark stage with drifting ticket silhouettes, and the form on cream
/// "ticket paper". Extras: password-strength meter, shake on a failed attempt, server-address button
/// (the phone needs the right PC address BEFORE it can sign in). The screen only draws and animates; the rules, the busy flag and the
/// error messages live in [AuthFormViewModel].
class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});
  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> with TickerProviderStateMixin {
  // Typed text is UI state; the view model receives the values on submit.
  final _name = TextEditingController();
  final _mobile = TextEditingController();
  final _password = TextEditingController();
  late final AnimationController _shake = AnimationController(vsync: this, duration: const Duration(milliseconds: 450));
  late final AnimationController _drift = AnimationController(vsync: this, duration: const Duration(seconds: 14))..repeat(reverse: true);

  @override
  void dispose() {
    _shake.dispose();
    _drift.dispose();
    _name.dispose();
    _mobile.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final ok = await context.read<AuthFormViewModel>().submit(name: _name.text, mobile: _mobile.text, password: _password.text);
    if (ok) {
      HapticFeedback.mediumImpact(); // the auth gate swaps this screen for the app as soon as the user is set
    } else {
      _fail();
    }
  }

  void _fail() {
    HapticFeedback.heavyImpact();
    _shake.forward(from: 0);
  }

  @override
  Widget build(BuildContext context) {
    final form = context.watch<AuthFormViewModel>();
    final expired = context.watch<AuthViewModel>().sessionExpired;
    final tt = Theme.of(context).textTheme;

    return Scaffold(
      backgroundColor: QE.ink,
      body: Stack(fit: StackFit.expand, children: [
        // Soft violet glow + three drifting ticket silhouettes.
        const DecoratedBox(decoration: BoxDecoration(gradient: RadialGradient(center: Alignment(0, -.7), radius: 1.1, colors: [Color(0xFF3A2F8F), QE.ink]))),
        AnimatedBuilder(
          animation: _drift,
          builder: (_, _) => Stack(children: [
            _ghost(left: -30 + 30 * _drift.value, top: 70, angle: -.35, color: QE.violet),
            _ghost(left: 210 - 40 * _drift.value, top: 150, angle: .28, color: QE.coral),
            _ghost(left: 40 + 20 * _drift.value, top: 640 - 30 * _drift.value, angle: .18, color: QE.mint),
          ]),
        ),
        SafeArea(
          child: Stack(children: [
            Align(
              alignment: Alignment.topRight,
              child: IconButton(
                tooltip: 'Server address',
                icon: const Icon(Icons.settings_ethernet, color: Colors.white70),
                onPressed: () => showServerDialog(context),
              ),
            ),
            Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(22),
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  // Logo mark: a violet ticket with a number-ticket icon.
                  TweenAnimationBuilder<double>(
                    tween: Tween(begin: 0, end: 1),
                    duration: const Duration(milliseconds: 800),
                    curve: Curves.elasticOut,
                    builder: (_, t, child) => Transform.rotate(angle: -.12 * (1 - t), child: Transform.scale(scale: .5 + .5 * t, child: child)),
                    child: SizedBox(
                      width: 92, height: 66,
                      child: ClipPath(
                        clipper: const TicketClipper(notchY: 33, notchRadius: 9, cornerRadius: 16),
                        child: Container(
                          color: QE.violet,
                          child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                            const Icon(Icons.confirmation_number_outlined, color: Colors.white, size: 34),
                            Container(margin: const EdgeInsets.only(left: 8), width: 8, height: 8, decoration: const BoxDecoration(color: QE.coral, shape: BoxShape.circle)),
                          ]),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text('QueueEase', style: tt.displaySmall?.copyWith(color: Colors.white, fontSize: 40)),
                  const SizedBox(height: 4),
                  Text('Skip the wait. Keep the time.', style: QE.mono(size: 12.5, color: Colors.white60, weight: FontWeight.w400, spacing: .4)),
                  const SizedBox(height: 26),
                  AnimatedBuilder(
                    animation: _shake,
                    builder: (_, child) => Transform.translate(offset: Offset(math.sin(_shake.value * math.pi * 6) * 10 * (1 - _shake.value), 0), child: child),
                    child: _formCard(form, expired, tt),
                  ),
                ]),
              ),
            ),
          ]),
        ),
      ]),
    );
  }

  Widget _ghost({required double left, required double top, required double angle, required Color color}) => Positioned(
        left: left,
        top: top,
        child: Transform.rotate(
          angle: angle,
          child: Opacity(
            opacity: .16,
            child: SizedBox(width: 190, height: 96, child: ClipPath(clipper: const TicketClipper(notchY: 48, notchRadius: 12, cornerRadius: 18), child: Container(color: color))),
          ),
        ),
      );

  Widget _formCard(AuthFormViewModel form, bool expired, TextTheme tt) {
    final register = form.registerMode;
    // The card is cream "ticket paper" in both light and dark mode, so its inputs always use the LIGHT theme.
    return Theme(
      data: QE.build(Brightness.light),
      child: Builder(builder: (context) {
        final cs = Theme.of(context).colorScheme;
        return Container(
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(color: QE.cream, borderRadius: BorderRadius.circular(28), boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: .35), blurRadius: 30, offset: const Offset(0, 14))]),
          child: AnimatedSize(
              duration: const Duration(milliseconds: 260),
              curve: Curves.easeOut,
              child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Text(register ? 'Create account' : 'Welcome back', style: tt.headlineSmall?.copyWith(color: QE.ink)),
                const SizedBox(height: 4),
                Text(register ? 'Takes 20 seconds. No payment needed.' : 'Sign in with your mobile number.', style: TextStyle(color: cs.onSurfaceVariant)),
                const SizedBox(height: 18),
                if (expired && form.banner == null) _Banner('Your session expired. Please sign in again.', QE.amber, Icons.lock_clock),
                if (form.banner != null) _Banner(form.banner!, QE.coral, Icons.error_outline),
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
                  controller: _mobile,
                  keyboardType: TextInputType.phone,
                  autofillHints: const [AutofillHints.telephoneNumber],
                  maxLength: 10,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                  textInputAction: TextInputAction.next,
                  decoration: InputDecoration(labelText: 'Mobile number', prefixText: '+91  ', prefixIcon: const Icon(Icons.phone_iphone), counterText: '', errorText: form.errorFor('mobile')),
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
                  child: form.busy ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white)) : Text(register ? 'CREATE ACCOUNT' : 'SIGN IN'),
                ),
                TextButton(
                  onPressed: form.busy ? null : form.toggleMode,
                  child: Text(register ? 'Already have an account? Sign in' : 'New here? Create an account'),
                ),
              ]),
            ),
          );
      }),
    );
  }
}

class _Banner extends StatelessWidget {
  final String text;
  final Color color;
  final IconData icon;
  const _Banner(this.text, this.color, this.icon);
  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(color: color.withValues(alpha: .15), borderRadius: BorderRadius.circular(14), border: Border.all(color: color.withValues(alpha: .5))),
        child: Row(children: [Icon(icon, color: color, size: 20), const SizedBox(width: 10), Expanded(child: Text(text, style: const TextStyle(color: QE.ink, fontWeight: FontWeight.w600)))]),
      );
}

/// Animated bar + label for a 0-4 strength score (computed by utils/validators.dart). Only guidance: the backend enforces the real rule.
class _StrengthMeter extends StatelessWidget {
  final int score;
  const _StrengthMeter(this.score);
  @override
  Widget build(BuildContext context) {
    const colors = [Colors.grey, QE.coral, QE.amber, Color(0xFF7BD389), QE.mint];
    const labels = ['', 'Weak', 'Okay', 'Good', 'Strong'];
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
        SizedBox(width: 48, child: Text(labels[score], style: TextStyle(color: colors[score], fontWeight: FontWeight.w800, fontSize: 12))),
      ]),
    );
  }
}
