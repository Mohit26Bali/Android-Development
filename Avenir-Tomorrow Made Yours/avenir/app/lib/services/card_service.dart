import '../models/bank_card.dart';
import '../repositories/card_repository.dart';

/// Card rules on the app side. The backend checks them all again.
class CardService {
  final CardRepository _repository = CardRepository();

  Future<List<BankCard>> getCards() => _repository.getCards();

  Future<void> setFrozen(BankCard card, bool frozen) =>
      _repository.setFrozen(card.cardId, frozen);

  Future<void> saveSettings(BankCard card, bool online, String dailyLimit) =>
      _repository.saveSettings(card.cardId, online, dailyLimit);

  Future<void> pay(
    BankCard card,
    String merchant,
    String amount,
    bool online,
  ) => _repository.pay(card.cardId, merchant.trim(), amount.trim(), online);

  /// Null when the limit is acceptable, otherwise the reason.
  String? checkLimit(String? value) {
    final text = value?.trim() ?? '';
    final amount = double.tryParse(text);
    if (amount == null || amount < 0) return 'Enter a number, 0 or more';
    if (amount > 100000) return 'The most is 100000';
    if (!RegExp(r'^\d+(\.\d{1,2})?$').hasMatch(text)) {
      return 'Use at most 2 decimal places';
    }
    return null;
  }

  /// Null when the amount is acceptable, otherwise the reason.
  String? checkAmount(String? value) {
    final text = value?.trim() ?? '';
    final amount = double.tryParse(text);
    if (amount == null || amount <= 0) return 'Enter an amount above zero';
    if (!RegExp(r'^\d+(\.\d{1,2})?$').hasMatch(text)) {
      return 'Use at most 2 decimal places';
    }
    return null;
  }
}
