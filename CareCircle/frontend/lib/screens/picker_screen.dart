import '../widgets/press_scale.dart';
import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../models/profile.dart';
import '../utils/app_theme.dart';
import '../utils/constants.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/pin_viewmodel.dart';
import '../widgets/common.dart';
import 'server_dialog.dart';

/// The sign-in screen: "Who's using CareCircle?" Everyone in the household has a card; tap yours, then enter your PIN.
/// (Like a streaming-app profile picker: quick to use on a shared family phone.)
class PickerScreen extends StatelessWidget {
  const PickerScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthViewModel>();
    final cs = Theme.of(context).colorScheme;

    return Scaffold(
      body: Stack(children: [
        // Warm photo header that melts into the page colour.
        SizedBox(
          height: 300,
          width: double.infinity,
          child: Stack(fit: StackFit.expand, children: [
            Image.asset('assets/images/hero.jpg', fit: BoxFit.cover),
            DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [CC.plum.withValues(alpha: .35), cs.surface]))),
          ]),
        ),
        SafeArea(
          child: Column(children: [
            Align(
              alignment: Alignment.topRight,
              child: IconButton(tooltip: 'Server address', icon: const Icon(Icons.settings_ethernet, color: Colors.white), onPressed: () => showServerDialog(context, onSaved: auth.loadProfiles)),
            ),
            const SizedBox(height: 56),
            Text('Who\'s using', style: CC.head(size: 22, color: cs.onSurfaceVariant)),
            Text('CareCircle?', style: CC.head(size: 46, color: cs.onSurface)),
            const SizedBox(height: 6),
            if (auth.sessionExpired)
              Container(
                margin: const EdgeInsets.only(top: 8),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                decoration: BoxDecoration(color: CC.butter.withValues(alpha: .35), borderRadius: BorderRadius.circular(16)),
                child: const Text('Your session ended. Pick yourself to continue.', style: TextStyle(fontWeight: FontWeight.w700)),
              ),
            Expanded(
              child: auth.loadingProfiles && auth.profiles.isEmpty
                  ? const Center(child: CircularProgressIndicator(color: CC.coral))
                  : auth.profilesError != null && auth.profiles.isEmpty
                      ? ErrorView(message: auth.profilesError!.message, isNetwork: auth.profilesError!.isNetwork, onRetry: auth.loadProfiles, onSettings: () => showServerDialog(context, onSaved: auth.loadProfiles))
                      : SingleChildScrollView(
                          padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                          child: Wrap(
                            alignment: WrapAlignment.center,
                            spacing: 16,
                            runSpacing: 16,
                            children: [
                              for (final (i, p) in auth.profiles.indexed)
                                FadeSlideIn(index: i, child: _ProfileCard(profile: p, onTap: () => _openPin(context, p))),
                            ],
                          ),
                        ),
            ),
          ]),
        ),
      ]),
    );
  }

  void _openPin(BuildContext context, Profile p) {
    HapticFeedback.selectionClick();
    Navigator.push(context, PageRouteBuilder(
      transitionDuration: const Duration(milliseconds: 380),
      pageBuilder: (_, a, _) => FadeTransition(opacity: a, child: PinScreen(profile: p)),
    ));
  }
}

class _ProfileCard extends StatelessWidget {
  final Profile profile;
  final VoidCallback onTap;
  const _ProfileCard({required this.profile, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final w = (MediaQuery.of(context).size.width - 48 - 16) / 2;
    return PressScale(
      onTap: onTap,
      child: Container(
        width: w,
        padding: const EdgeInsets.symmetric(vertical: 18),
        decoration: BoxDecoration(
          color: cs.surfaceContainerLow,
          borderRadius: BorderRadius.circular(32),
          border: Border.all(color: CC.hex(profile.color).withValues(alpha: .6), width: 2.5),
          boxShadow: [BoxShadow(color: CC.hex(profile.color).withValues(alpha: .25), blurRadius: 22, offset: const Offset(0, 10))],
        ),
        child: Column(children: [
          Hero(tag: 'avatar-${profile.id}', child: Avatar.profile(profile, size: 84)),
          const SizedBox(height: 10),
          Text(profile.firstName, style: CC.head(size: 22, color: cs.onSurface)),
          const SizedBox(height: 4),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
            decoration: BoxDecoration(color: CC.hex(profile.color).withValues(alpha: .25), borderRadius: BorderRadius.circular(12)),
            child: Text(profile.adult ? '${profile.roleLabel} · grown-up' : profile.roleLabel, style: TextStyle(color: cs.onSurface, fontWeight: FontWeight.w800, fontSize: 12)),
          ),
        ]),
      ),
    );
  }
}

/// Full-screen PIN pad: four dots that fill (and bounce) as you type, a big keypad, and a shake when the PIN is wrong.
/// The server counts wrong attempts: after 5 it locks that profile for 2 minutes and answers 429, which is shown here.
class PinScreen extends StatelessWidget {
  final Profile profile;
  const PinScreen({super.key, required this.profile});

  /// The pad owns a short-lived view model (digits typed, busy flag, error); the widget below only draws it and plays the shake.
  @override
  Widget build(BuildContext context) => ChangeNotifierProvider(create: (c) => PinViewModel(c.read<AuthViewModel>(), profile), child: _PinPad(profile: profile));
}

class _PinPad extends StatefulWidget {
  final Profile profile;
  const _PinPad({required this.profile});
  @override
  State<_PinPad> createState() => _PinPadState();
}

class _PinPadState extends State<_PinPad> with SingleTickerProviderStateMixin {
  late final AnimationController _shake = AnimationController(vsync: this, duration: const Duration(milliseconds: 450));

  @override
  void dispose() { _shake.dispose(); super.dispose(); }

  Future<void> _tap(String d) async {
    final vm = context.read<PinViewModel>();
    if (vm.busy || vm.pin.length >= pinLength) return;
    HapticFeedback.selectionClick();
    final signIn = vm.press(d); // non-null when this digit completed the PIN: the view model submits it
    if (signIn != null) await _afterSubmit(signIn);
  }

  void _back() {
    HapticFeedback.selectionClick();
    context.read<PinViewModel>().backspace();
  }

  Future<void> _afterSubmit(Future<bool> signIn) async {
    final nav = Navigator.of(context);
    final ok = await signIn;
    if (!mounted) return;
    if (ok) {
      HapticFeedback.heavyImpact();
      nav.popUntil((r) => r.isFirst); // the auth gate swaps the picker for the app as soon as the member is set
    } else {
      HapticFeedback.vibrate();
      _shake.forward(from: 0);
    }
  }

  @override
  Widget build(BuildContext context) {
    final vm = context.watch<PinViewModel>();
    final cs = Theme.of(context).colorScheme;
    final p = widget.profile;
    final pin = vm.pin, error = vm.error, busy = vm.busy;
    return Scaffold(
      appBar: AppBar(leading: IconButton(tooltip: 'Back', icon: const Icon(Icons.arrow_back_rounded), onPressed: () => Navigator.pop(context))),
      body: SafeArea(
        child: Column(children: [
          const Spacer(),
          Hero(tag: 'avatar-${p.id}', child: Avatar.profile(p, size: 104, ring: true)),
          const SizedBox(height: 14),
          Text('Hi ${p.firstName}!', style: CC.head(size: 34, color: cs.onSurface)),
          const SizedBox(height: 4),
          Text('Enter your 4-digit PIN', style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w700)),
          const SizedBox(height: 22),
          AnimatedBuilder(
            animation: _shake,
            builder: (_, child) => Transform.translate(offset: Offset(math.sin(_shake.value * math.pi * 6) * 12 * (1 - _shake.value), 0), child: child),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              for (var i = 0; i < pinLength; i++)
                AnimatedContainer(
                  duration: const Duration(milliseconds: 220),
                  curve: Curves.easeOutBack,
                  margin: const EdgeInsets.symmetric(horizontal: 9),
                  width: i < pin.length ? 26 : 20,
                  height: i < pin.length ? 26 : 20,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: i < pin.length ? (error != null ? CC.alarm : CC.coral) : Colors.transparent,
                    border: Border.all(color: error != null ? CC.alarm : CC.coral, width: 3),
                  ),
                ),
            ]),
          ),
          SizedBox(
            height: 54,
            child: Center(
              child: busy
                  ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 3, color: CC.coral))
                  : Padding(padding: const EdgeInsets.symmetric(horizontal: 30), child: Text(error ?? '', textAlign: TextAlign.center, style: const TextStyle(color: CC.alarm, fontWeight: FontWeight.w800))),
            ),
          ),
          const Spacer(),
          // Keypad: three rows of three, then [blank] 0 [delete].
          for (final row in [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['', '0', '<']])
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                for (final k in row)
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 9),
                    child: k.isEmpty
                        ? const SizedBox(width: 78, height: 78)
                        : _Key(label: k, onTap: () => k == '<' ? _back() : _tap(k)),
                  ),
              ]),
            ),
          const SizedBox(height: 8),
        ]),
      ),
    );
  }
}

class _Key extends StatelessWidget {
  final String label;
  final VoidCallback onTap;
  const _Key({required this.label, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Material(
      color: cs.surfaceContainerLow,
      shape: CircleBorder(side: BorderSide(color: cs.outlineVariant, width: 2)),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: onTap,
        child: SizedBox(width: 78, height: 78, child: Center(child: label == '<' ? Icon(Icons.backspace_outlined, color: cs.onSurface) : Text(label, style: CC.head(size: 32, color: cs.onSurface)))),
      ),
    );
  }
}
