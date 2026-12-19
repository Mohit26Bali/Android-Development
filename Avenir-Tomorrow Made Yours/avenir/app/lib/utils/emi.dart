import 'dart:math';

/// The loan and deposit maths, the same formulas the backend uses, so the
/// calculator can answer instantly while a slider moves. The backend does its
/// own sums when the customer really applies.
class Emi {
  Emi._();

  /// EMI = P x r x (1 + r)^n / ((1 + r)^n - 1), r = yearly % / 12 / 100.
  /// Rounded to cents, like the server does.
  static double monthly(double principal, double yearlyPercent, int months) {
    final r = yearlyPercent / 1200;
    if (r == 0) return _cents(principal / months);
    final growth = pow(1 + r, months);
    return _cents(principal * r * growth / (growth - 1));
  }

  /// Fixed deposit: simple interest, principal x rate x months / 1200.
  static double maturity(double principal, double yearlyPercent, int months) =>
      _cents(principal + principal * yearlyPercent * months / 1200);

  static double _cents(double value) => (value * 100).roundToDouble() / 100;
}
