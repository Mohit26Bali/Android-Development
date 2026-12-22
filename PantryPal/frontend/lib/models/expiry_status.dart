/// Expiry state is decided by the BACKEND (see PantryItemResponse.java); the app only reads it.
enum ExpiryStatus {
  noExpiry,
  fresh,
  expiringSoon,
  expired;

  /// Maps the API's string ("EXPIRING_SOON") to the enum.
  static ExpiryStatus fromApi(String s) => switch (s) {
        'EXPIRED' => ExpiryStatus.expired,
        'EXPIRING_SOON' => ExpiryStatus.expiringSoon,
        'FRESH' => ExpiryStatus.fresh,
        _ => ExpiryStatus.noExpiry,
      };
}
