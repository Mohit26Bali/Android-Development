import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../utils/app_theme.dart';
import '../utils/validators.dart';
import '../viewmodels/auth_form_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../widgets/common.dart';
import 'server_dialog.dart';

/// Sign in / create account on a dark "workshop" stage: a dimmed workbench photo, marching hazard tape, and the form.
/// Extras: password-strength meter, shake on a failed attempt, and a
/// server-address button (the phone needs the right PC address BEFORE it can sign in).
class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});
  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> with SingleTickerProviderStateMixin {
  final _key = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _flat = TextEditingController();
  final _password = TextEditingController();
  late final AnimationController _shake = AnimationController(vsync: this, duration: const Duration(milliseconds: 450));

  @override
  void dispose() {
    _shake.dispose();
    _name.dispose();
    _email.dispose();
    _flat.dispose();
    _password.dispose();
    super.dispose();
  }

  /// The view model validates and signs in; the form fields below just display its errors.
  Future<void> _submit() async {
    final ok = await context.read<AuthFormViewModel>().submit(name: _name.text, email: _email.text, flat: _flat.text, password: _password.text);
    if (!mounted) return;
    if (ok) {
      HapticFeedback.mediumImpact(); // the auth gate swaps this screen for the app as soon as the user is set
    } else {
      _key.currentState?.validate(); // re-run the field validators, which read the view model's errors
      _fail();
    }
  }

  void _fail() {
    HapticFeedback.heavyImpact();
    _shake.forward(from: 0);
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthViewModel>();
    final form = context.watch<AuthFormViewModel>();
    final isRegister = form.registerMode, isBusy = form.busy, hidePw = form.hidePassword;
    final bannerText = form.banner;
    final cs = Theme.of(context).colorScheme;

    return Scaffold(
      backgroundColor: FX.graphite,
      body: Stack(fit: StackFit.expand, children: [
        Image.asset('assets/images/hero.jpg', fit: BoxFit.cover),
        DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [FX.graphite.withValues(alpha: .78), FX.graphite.withValues(alpha: .96)]))),
        const Positioned(top: 0, left: 0, right: 0, child: HazardStripe(height: 16, animate: true)),
        SafeArea(
          child: Stack(children: [
            Align(
              alignment: Alignment.topRight,
              child: Padding(
                padding: const EdgeInsets.only(top: 14),
                child: IconButton(tooltip: 'Server address', icon: const Icon(Icons.settings_ethernet, color: Colors.white70), onPressed: () => showServerDialog(context)),
              ),
            ),
            Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(22, 30, 22, 22),
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  // Logo: a hazard-yellow tile with a wrench that swings in.
                  TweenAnimationBuilder<double>(
                    tween: Tween(begin: 0, end: 1),
                    duration: const Duration(milliseconds: 900),
                    curve: Curves.elasticOut,
                    builder: (_, t, child) => Transform.rotate(angle: -.6 * (1 - t), child: Transform.scale(scale: .4 + .6 * t, child: child)),
                    child: Container(
                      width: 78, height: 78,
                      decoration: BoxDecoration(color: FX.hazard, borderRadius: BorderRadius.circular(20), boxShadow: [BoxShadow(color: FX.hazard.withValues(alpha: .35), blurRadius: 30)]),
                      child: const Icon(Icons.build_rounded, size: 44, color: FX.graphite),
                    ),
                  ),
                  const SizedBox(height: 10),
                  Text('FIXIT', style: FX.head(size: 76, color: Colors.white, spacing: 4)),
                  Text('REPORT IT. TRACK IT. FIXED.', style: FX.mono(size: 11.5, color: FX.hazard, spacing: 2.4)),
                  const SizedBox(height: 22),
                  AnimatedBuilder(
                    animation: _shake,
                    builder: (_, child) => Transform.translate(offset: Offset(math.sin(_shake.value * math.pi * 6) * 10 * (1 - _shake.value), 0), child: child),
                    child: Container(
                      padding: const EdgeInsets.all(20),
                      decoration: BoxDecoration(color: FX.steel.withValues(alpha: .94), borderRadius: BorderRadius.circular(22), border: Border.all(color: FX.steelHi, width: 1.5)),
                      child: Form(
                        key: _key,
                        child: AnimatedSize(
                          duration: const Duration(milliseconds: 260),
                          curve: Curves.easeOut,
                          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                            Text(isRegister ? 'CREATE ACCOUNT' : 'SIGN IN', style: FX.head(size: 28, color: Colors.white)),
                            const SizedBox(height: 14),
                            if (auth.sessionExpired && bannerText == null) _Banner('Your session expired. Please sign in again.', FX.medium, Icons.lock_clock),
                            if (bannerText != null) _Banner(bannerText, FX.high, Icons.error_outline),
                            if (isRegister) ...[
                              TextFormField(
                                controller: _name,
                                textCapitalization: TextCapitalization.words,
                                autofillHints: const [AutofillHints.name],
                                textInputAction: TextInputAction.next,
                                decoration: const InputDecoration(labelText: 'Full name', prefixIcon: Icon(Icons.person_outline)),
                                validator: (v) => form.errorFor('name'),
                              ),
                              const SizedBox(height: 12),
                              TextFormField(
                                controller: _flat,
                                textCapitalization: TextCapitalization.characters,
                                textInputAction: TextInputAction.next,
                                decoration: const InputDecoration(labelText: 'Flat number (e.g. B-402)', prefixIcon: Icon(Icons.apartment)),
                                validator: (v) => form.errorFor('flat'),
                              ),
                              const SizedBox(height: 12),
                            ],
                            TextFormField(
                              controller: _email,
                              keyboardType: TextInputType.emailAddress,
                              autofillHints: const [AutofillHints.email],
                              autocorrect: false,
                              textInputAction: TextInputAction.next,
                              decoration: const InputDecoration(labelText: 'Email', prefixIcon: Icon(Icons.mail_outline)),
                              validator: (v) => form.errorFor('email'),
                            ),
                            const SizedBox(height: 12),
                            TextFormField(
                              controller: _password,
                              obscureText: hidePw,
                              autofillHints: const [AutofillHints.password],
                              textInputAction: TextInputAction.done,
                              onChanged: (_) => setState(() {}), // refreshes the strength meter
                              onFieldSubmitted: (_) => _submit(),
                              decoration: InputDecoration(
                                labelText: 'Password',
                                prefixIcon: const Icon(Icons.lock_outline),
                                suffixIcon: IconButton(tooltip: 'Show or hide password', icon: Icon(hidePw ? Icons.visibility_outlined : Icons.visibility_off_outlined), onPressed: form.toggleHidePassword),
                              ),
                              validator: (v) => form.errorFor('password'),
                            ),
                            if (isRegister) _StrengthMeter(_password.text),
                            const SizedBox(height: 18),
                            FilledButton(
                              onPressed: isBusy ? null : _submit,
                              child: isBusy ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 3, color: FX.graphite)) : Text(isRegister ? 'CREATE ACCOUNT' : 'CLOCK IN'),
                            ),
                            TextButton(
                              onPressed: isBusy ? null : form.toggleMode,
                              child: Text(isRegister ? 'Already have an account? Sign in' : 'New resident? Create an account', style: TextStyle(color: cs.onSurface.withValues(alpha: .8))),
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
  final Color color;
  final IconData icon;
  const _Banner(this.text, this.color, this.icon);
  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(color: color.withValues(alpha: .16), borderRadius: BorderRadius.circular(12), border: Border.all(color: color.withValues(alpha: .6))),
        child: Row(children: [Icon(icon, color: color, size: 20), const SizedBox(width: 10), Expanded(child: Text(text, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600)))]),
      );
}

/// Animated bar + label. Only guidance: the backend enforces the real rule (8+ characters, a letter and a number).
class _StrengthMeter extends StatelessWidget {
  final String pw;
  const _StrengthMeter(this.pw);
  @override
  Widget build(BuildContext context) {
    final score = passwordStrength(pw); // the rule for the score lives in utils/validators.dart
    const colors = [Colors.grey, FX.high, FX.medium, Color(0xFF8BD16B), FX.resolved];
    const labels = ['', 'Weak', 'Okay', 'Good', 'Strong'];
    return Padding(
      padding: const EdgeInsets.only(top: 10),
      child: Row(children: [
        Expanded(
          child: TweenAnimationBuilder<double>(
            tween: Tween(begin: 0, end: score / 4),
            duration: const Duration(milliseconds: 300),
            builder: (_, v, _) => ClipRRect(borderRadius: BorderRadius.circular(6), child: LinearProgressIndicator(value: v, minHeight: 6, color: colors[score], backgroundColor: Colors.white12)),
          ),
        ),
        const SizedBox(width: 10),
        SizedBox(width: 48, child: Text(labels[score], style: TextStyle(color: colors[score], fontWeight: FontWeight.w800, fontSize: 12))),
      ]),
    );
  }
}
