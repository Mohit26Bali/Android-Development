import '../data/api_client.dart';
import '../models/bank_card.dart';

/// Data access for debit cards.
class CardRepository {
  final ApiClient _client = ApiClient();

  /// GET /cards
  Future<List<BankCard>> getCards() async {
    final body = await _client.get('/cards') as List<dynamic>;
    return body.map((json) => BankCard.fromJson(json)).toList();
  }

  /// POST /cards/{id}/freeze or /unfreeze
  Future<void> setFrozen(int cardId, bool frozen) =>
      _client.post('/cards/$cardId/${frozen ? 'freeze' : 'unfreeze'}', {});

  /// PUT /cards/{id}/settings
  Future<void> saveSettings(int cardId, bool online, String dailyLimit) =>
      _client.put('/cards/$cardId/settings', {
        'onlinePayments': online,
        'dailyLimit': dailyLimit,
      });

  /// POST /cards/{id}/pay: a simulated purchase
  Future<void> pay(int cardId, String merchant, String amount, bool online) =>
      _client.post('/cards/$cardId/pay', {
        'merchant': merchant,
        'amount': amount,
        'online': online,
      });
}
