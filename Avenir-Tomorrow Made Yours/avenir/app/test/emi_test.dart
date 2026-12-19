import 'package:avenir_app/utils/emi.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('the EMI matches the textbook answer', () {
    // 100000 at 12% a year for 12 months
    expect(Emi.monthly(100000, 12, 12), 8884.88);
  });

  test('the phone and the backend agree on the same loans', () {
    // These numbers came from the real backend (GET /api/loans/emi and POST /api/loans)
    expect(Emi.monthly(200000, 8, 240), 1672.88); // home loan, 8%
    expect(Emi.monthly(30000, 9, 36), 953.99); // car loan, 9%
  });

  test('a deposit pays simple interest', () {
    expect(Emi.maturity(5000, 6.5, 12), 5325.0);
    expect(Emi.maturity(10000, 6, 6), 10300.0);
  });

  test('a lower rate means a lower installment', () {
    expect(Emi.monthly(50000, 7, 36) < Emi.monthly(50000, 10.5, 36), isTrue);
  });
}
