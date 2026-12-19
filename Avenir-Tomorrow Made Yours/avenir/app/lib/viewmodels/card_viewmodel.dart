import 'package:flutter/foundation.dart';

import '../data/api_client.dart';
import '../models/bank_card.dart';
import '../services/card_service.dart';

/// The customer's cards and what they can do.
class CardViewModel extends ChangeNotifier {
  final CardService _service = CardService();

  List<BankCard> cards = [];
  bool isLoading = false;
  bool isBusy = false; // a change or a payment is being sent
  String? error;
  bool sessionExpired = false;

  String? checkLimit(String? value) => _service.checkLimit(value);

  String? checkAmount(String? value) => _service.checkAmount(value);

  Future<void> load() async {
    isLoading = true;
    error = null;
    sessionExpired = false;
    notifyListeners();

    try {
      cards = await _service.getCards();
    } on ApiException catch (e) {
      error = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isLoading = false;
    notifyListeners();
  }

  /// Each action returns null on success, otherwise the message to show.
  Future<String?> setFrozen(BankCard card, bool frozen) =>
      _run(() => _service.setFrozen(card, frozen));

  Future<String?> saveSettings(BankCard card, bool online, String limit) =>
      _run(() => _service.saveSettings(card, online, limit));

  Future<String?> pay(
    BankCard card,
    String merchant,
    String amount,
    bool online,
  ) => _run(() => _service.pay(card, merchant, amount, online));

  // Runs one change, then reloads the cards so the screen shows the truth
  Future<String?> _run(Future<void> Function() action) async {
    isBusy = true;
    notifyListeners();

    String? failure;
    try {
      await action();
    } on ApiException catch (e) {
      failure = e.message;
      sessionExpired = e.statusCode == 401;
    }

    isBusy = false;
    notifyListeners();
    if (failure == null) await load();
    return failure;
  }

  /// On logout, so the next user never sees these cards.
  void clear() {
    cards = [];
    error = null;
    sessionExpired = false;
    notifyListeners();
  }
}
