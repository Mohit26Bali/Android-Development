/// The numbers on the admin's overview, as returned by GET /api/admin/summary.
class AdminSummary {
  final int customers;
  final int accounts;
  final int blockedAccounts;
  final double totalDeposits;
  final int transactions;
  final int transactionsToday;

  const AdminSummary({
    required this.customers,
    required this.accounts,
    required this.blockedAccounts,
    required this.totalDeposits,
    required this.transactions,
    required this.transactionsToday,
  });

  factory AdminSummary.fromJson(Map<String, dynamic> json) {
    return AdminSummary(
      customers: (json['customers'] as num).toInt(),
      accounts: (json['accounts'] as num).toInt(),
      blockedAccounts: (json['blockedAccounts'] as num).toInt(),
      totalDeposits: (json['totalDeposits'] as num).toDouble(),
      transactions: (json['transactions'] as num).toInt(),
      transactionsToday: (json['transactionsToday'] as num).toInt(),
    );
  }
}
