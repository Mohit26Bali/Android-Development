import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/account.dart';
import '../viewmodels/account_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import '../viewmodels/notification_viewmodel.dart';
import '../theme.dart';
import '../utils/format.dart';
import 'account_details_screen.dart';
import 'beneficiaries_screen.dart';
import '../widgets/password_dialog.dart';
import 'goals_screen.dart';
import 'pay_bill_screen.dart';
import 'service_hub_screen.dart';
import '../widgets/profile_button.dart';
import '../widgets/promo_carousel.dart';
import 'cards_screen.dart';
import 'cash_screen.dart';
import 'insights_screen.dart';
import 'deposits_screen.dart';
import 'loans_screen.dart';
import 'history_screen.dart';
import 'notifications_screen.dart';
import 'transfer_screen.dart';

/// The customer's home: their name and accounts.
class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  @override
  void initState() {
    super.initState();
    // Load after the first frame has been drawn
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  // Fetch the accounts; an expired token sends the user back to login
  Future<void> _load() async {
    if (!mounted) return;
    final accounts = context.read<AccountViewModel>();
    final auth = context.read<AuthViewModel>();

    context.read<NotificationViewModel>().load(); // the bell's badge
    await accounts.loadAccounts();
    if (accounts.sessionExpired) await auth.logout();
  }

  // Ask which type, create it on the server, then say how it went
  Future<void> _openAccount() async {
    final type = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: AppColors.card,
      builder: (sheetContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text('Which account would you like to open?'),
            ),
            ListTile(
              leading: const Icon(Icons.savings_outlined),
              title: const Text('Savings account'),
              onTap: () => Navigator.pop(sheetContext, 'SAVINGS'),
            ),
            ListTile(
              leading: const Icon(Icons.business_center_outlined),
              title: const Text('Current account'),
              onTap: () => Navigator.pop(sheetContext, 'CURRENT'),
            ),
          ],
        ),
      ),
    );
    if (type == null || !mounted) return;

    // Opening an account needs the password again
    final password = await showDialog<String>(
      context: context,
      builder: (_) => PasswordDialog(
        title: 'Open a ${type.toLowerCase()} account',
        message: 'Type your password to confirm.',
        actionLabel: 'Open',
      ),
    );
    if (password == null || !mounted) return;

    final accounts = context.read<AccountViewModel>();
    final auth = context.read<AuthViewModel>();
    final messenger = ScaffoldMessenger.of(context);

    final failure = await accounts.openAccount(type, password);
    if (accounts.sessionExpired) {
      await auth.logout();
      return;
    }
    messenger.showSnackBar(
      SnackBar(content: Text(failure ?? 'Your new account is open')),
    );
  }

  // History belongs to one account, so ask which when there are several
  Future<void> _openHistory(List<Account> accounts) async {
    var chosen = accounts.length == 1 ? accounts.first.accountId : null;

    chosen ??= await showModalBottomSheet<int>(
      context: context,
      backgroundColor: AppColors.card,
      builder: (sheetContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text('Choose an account'),
            ),
            for (final account in accounts)
              ListTile(
                leading: const Icon(Icons.account_balance),
                title: Text(maskAccountNumber(account.accountNumber)),
                subtitle: Text(account.accountType),
                onTap: () => Navigator.pop(sheetContext, account.accountId),
              ),
          ],
        ),
      ),
    );
    if (chosen == null || !mounted) return;

    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => HistoryScreen(accountId: chosen!)),
    );
  }

  // ---- services that hold sub-services open a page of choices first ----

  void _hub(String title, String intro, List<SubService> items) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => ServiceHubScreen(title: title, intro: intro, items: items),
      ),
    );
  }

  void _push(Widget screen) => Navigator.of(context).push(
    MaterialPageRoute(builder: (_) => screen),
  );

  void _transferHub() => _hub(
    'Transfer money',
    'Where is the money going?',
    [
      SubService(
        title: 'To a saved payee',
        subtitle: 'Pick someone you have paid before',
        image: 'assets/promo/transfer_payee.jpg',
        onTap: () => _push(const BeneficiariesScreen()),
      ),
      SubService(
        title: 'To a new account',
        subtitle: 'Type the account number yourself',
        image: 'assets/promo/transfer_new.jpg',
        onTap: () => _push(const TransferScreen()),
      ),
      SubService(
        title: 'Between my accounts',
        subtitle: 'Move money from one of your accounts to another',
        image: 'assets/promo/transfer_own.jpg',
        onTap: () {
          if (context.read<AccountViewModel>().activeAccounts.length < 2) {
            ScaffoldMessenger.of(context)
              ..hideCurrentSnackBar()
              ..showSnackBar(
                const SnackBar(content: Text('You need two active accounts for this')),
              );
            return;
          }
          _push(const TransferScreen(ownAccountsOnly: true));
        },
      ),
    ],
  );

  void _cashHub() => _hub(
    'Deposit & Withdraw',
    'Add money to an account, or take cash out.',
    [
      SubService(
        title: 'Deposit money',
        subtitle: 'Add up to 100,000 at a time',
        image: 'assets/promo/cash_deposit.jpg',
        onTap: () => _push(const CashScreen()),
      ),
      SubService(
        title: 'Withdraw cash',
        subtitle: 'Needs your password',
        image: 'assets/promo/cash_withdraw.jpg',
        onTap: () => _push(const CashScreen(startWithWithdraw: true)),
      ),
    ],
  );

  void _loansHub() => _hub(
    'Choose a loan',
    'Every kind of loan has its own rate and time to pay.',
    [
      SubService(
        title: 'Personal loan',
        subtitle: 'For anything you need. Quick and simple.',
        image: 'assets/promo/loan_personal.jpg',
        onTap: () => _push(const LoansScreen(initialType: 'PERSONAL')),
      ),
      SubService(
        title: 'Home loan',
        subtitle: 'Buy, build or fix a home. Up to 20 years.',
        image: 'assets/promo/loan_home.jpg',
        onTap: () => _push(const LoansScreen(initialType: 'HOME')),
      ),
      SubService(
        title: 'Car loan',
        subtitle: 'Drive away today and pay over up to 7 years.',
        image: 'assets/promo/loan_car.jpg',
        onTap: () => _push(const LoansScreen(initialType: 'CAR')),
      ),
      SubService(
        title: 'Education loan',
        subtitle: 'Fees and living costs, at our lowest rate.',
        image: 'assets/promo/loan_education.jpg',
        onTap: () => _push(const LoansScreen(initialType: 'EDUCATION')),
      ),
    ],
  );

  void _billsHub() => _hub(
    'Pay bills',
    'Choose the bill you want to pay.',
    [
      for (final b in const [
        ('ELECTRICITY', 'Electricity', 'Spark Power, City Grid', 'bill_electricity'),
        ('WATER', 'Water', 'AquaCity, Hydro Board', 'bill_water'),
        ('MOBILE', 'Mobile recharge', 'Zephyr Mobile, Nova Telecom', 'bill_mobile'),
        ('INTERNET', 'Internet', 'FiberLink, SkyNet', 'bill_internet'),
        ('TV', 'TV and streaming', 'StreamBox, CableOne', 'bill_tv'),
      ])
        SubService(
          title: b.$2,
          subtitle: b.$3,
          image: 'assets/promo/${b.$4}.jpg',
          onTap: () => _push(PayBillScreen(categoryKey: b.$1)),
        ),
    ],
  );

  // The sliding cards: each one opens the feature it talks about
  List<PromoItem> _promos() {
    void open(Widget screen) => Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => screen),
    );

    return [
      PromoItem(
        title: 'Earn up to 7.5% on a fixed deposit',
        subtitle: 'Lock money away for 6 to 36 months',
        icon: Icons.savings_outlined,
        image: 'assets/promo/deposit.jpg',
        colors: const [Color(0xFF0F766E), Color(0xFF064E3B)],
        onTap: () => open(const DepositsScreen()),
      ),
      PromoItem(
        title: 'Need cash? Borrow up to 100,000',
        subtitle: 'See your monthly installment first',
        icon: Icons.request_quote_outlined,
        image: 'assets/promo/loan.jpg',
        colors: const [Color(0xFF7C3AED), Color(0xFF3B0764)],
        onTap: _loansHub,
      ),
      PromoItem(
        title: 'Pay your bills without queues',
        subtitle: 'Electricity, water, mobile, internet and TV',
        icon: Icons.receipt_long_outlined,
        image: 'assets/promo/bills.jpg',
        colors: const [Color(0xFF0E7490), Color(0xFF164E63)],
        onTap: _billsHub,
      ),
      PromoItem(
        title: 'Saving for something special?',
        subtitle: 'Set a goal and watch it fill up',
        icon: Icons.flag_outlined,
        image: 'assets/promo/goals.jpg',
        colors: const [Color(0xFFBE185D), Color(0xFF831843)],
        onTap: () => open(const GoalsScreen()),
      ),
      PromoItem(
        title: 'Freeze your card in one tap',
        subtitle: 'Set daily limits and switch off online payments',
        icon: Icons.credit_card,
        image: 'assets/promo/card.jpg',
        colors: const [Color(0xFF1D4ED8), Color(0xFF1E3A8A)],
        onTap: () => open(const CardsScreen()),
      ),
      PromoItem(
        title: 'See where your money goes',
        subtitle: 'Charts of the last six months',
        icon: Icons.insights_outlined,
        image: 'assets/promo/insights.jpg',
        colors: const [Color(0xFFB45309), Color(0xFF78350F)],
        onTap: () => open(const InsightsScreen()),
      ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthViewModel>().user;
    final viewModel = context.watch<AccountViewModel>();
    final unread = context.watch<NotificationViewModel>().unread;

    return Scaffold(
      appBar: AppBar(
        // The logo replaces the plain title
        title: Image.asset('assets/logo_banner.png', height: 40),
        centerTitle: false,
        actions: [
          IconButton(
            tooltip: 'Notifications',
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => const NotificationsScreen(),
              ),
            ),
            icon: Badge(
              isLabelVisible: unread > 0,
              label: Text('$unread'),
              child: const Icon(Icons.notifications_outlined),
            ),
          ),
          const ProfileButton(),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Text(
              'Welcome, ${user?.name ?? ''}',
              style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 16),
            if (viewModel.accounts.isNotEmpty) ...[
              _TotalBalanceCard(
                total: viewModel.totalBalance,
                count: viewModel.accounts.length,
              ),
              const SizedBox(height: 12),
              PromoCarousel(items: _promos()),
              const SizedBox(height: 12),
              Row(
                children: [
                  _QuickAction(
                    icon: Icons.swap_horiz,
                    label: 'Transfer',
                    onTap: _transferHub,
                  ),
                  const SizedBox(width: 8),
                  _QuickAction(
                    icon: Icons.account_balance_wallet_outlined,
                    label: 'Cash',
                    onTap: _cashHub,
                  ),
                  const SizedBox(width: 8),
                  _QuickAction(
                    icon: Icons.groups_outlined,
                    label: 'Payees',
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => const BeneficiariesScreen(),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  _QuickAction(
                    icon: Icons.receipt_long,
                    label: 'History',
                    onTap: () => _openHistory(viewModel.accounts),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  _QuickAction(
                    icon: Icons.savings_outlined,
                    label: 'Deposits',
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const DepositsScreen()),
                    ),
                  ),
                  const SizedBox(width: 8),
                  _QuickAction(
                    icon: Icons.request_quote_outlined,
                    label: 'Loans',
                    onTap: _loansHub,
                  ),
                  const SizedBox(width: 8),
                  _QuickAction(
                    icon: Icons.receipt_outlined,
                    label: 'Bills',
                    onTap: _billsHub,
                  ),
                  const SizedBox(width: 8),
                  _QuickAction(
                    icon: Icons.flag_outlined,
                    label: 'Goals',
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const GoalsScreen()),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              const Text('Your accounts', style: TextStyle(fontSize: 16)),
              const SizedBox(height: 8),
            ],
            if (viewModel.isLoading)
              const Center(child: CircularProgressIndicator()),
            if (viewModel.error != null) ...[
              Text(viewModel.error!, textAlign: TextAlign.center),
              TextButton(onPressed: _load, child: const Text('Retry')),
            ],
            for (final account in viewModel.accounts)
              _AccountCard(
                account: account,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) =>
                        AccountDetailsScreen(accountId: account.accountId),
                  ),
                ),
              ),

            // A registered customer may not have any account yet
            if (!viewModel.isLoading && viewModel.error == null) ...[
              if (viewModel.accounts.isEmpty)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 32),
                  child: Text(
                    'You do not have an account yet.',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 16),
                  ),
                ),
              OutlinedButton.icon(
                onPressed: viewModel.isOpening ? null : _openAccount,
                icon: const Icon(Icons.add),
                label: Text(
                  viewModel.isOpening ? 'Opening...' : 'Open New Account',
                ),
                style: OutlinedButton.styleFrom(
                  padding: const EdgeInsets.all(16),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// One account: type, masked number, balance and status.
class _AccountCard extends StatelessWidget {
  final Account account;
  final VoidCallback onTap;

  const _AccountCard({required this.account, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Text('${account.accountType} ACCOUNT'),
                  const Spacer(),
                  Text(
                    account.status,
                    style: TextStyle(
                      color: account.status == 'ACTIVE'
                          ? Colors.greenAccent
                          : Colors.redAccent,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                maskAccountNumber(account.accountNumber),
                style: const TextStyle(color: AppColors.blue),
              ),
              const SizedBox(height: 12),
              const Text('Available balance'),
              Text(
                formatMoney(account.balance),
                style: const TextStyle(
                  fontSize: 28,
                  fontWeight: FontWeight.bold,
                  color: AppColors.gold,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// The sum of all accounts, shown first.
class _TotalBalanceCard extends StatelessWidget {
  final double total;
  final int count;

  const _TotalBalanceCard({required this.total, required this.count});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.gold),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF16306E), AppColors.card],
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Total balance'),
          const SizedBox(height: 8),
          Text(
            formatMoney(total),
            style: const TextStyle(
              fontSize: 34,
              fontWeight: FontWeight.bold,
              color: AppColors.gold,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            count == 1 ? '1 account' : '$count accounts',
            style: const TextStyle(color: AppColors.blue),
          ),
        ],
      ),
    );
  }
}

/// A square button under the total balance.
class _QuickAction extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _QuickAction({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Card(
        margin: EdgeInsets.zero,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 16),
            child: Column(
              children: [
                Icon(icon, color: AppColors.gold, size: 30),
                const SizedBox(height: 8),
                Text(label),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
