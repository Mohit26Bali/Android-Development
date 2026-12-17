import 'package:material_ui/material_ui.dart';

// Lets every tab ask "go back" without knowing how HomeScreen works.
// HomeScreen provides it; the tabs' back arrows read it.
class HomeNavigation extends InheritedWidget {
  final int tab; // 0 is Home
  final VoidCallback back;

  const HomeNavigation({
    super.key,
    required this.tab,
    required this.back,
    required super.child,
  });

  static HomeNavigation of(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<HomeNavigation>()!;

  @override
  bool updateShouldNotify(HomeNavigation old) => tab != old.tab;
}

// The "<" in the top bar of each tab. On Home it goes to your groups; on the
// other tabs it goes back to Home.
class HomeBackButton extends StatelessWidget {
  const HomeBackButton({super.key});

  @override
  Widget build(BuildContext context) {
    final navigation = HomeNavigation.of(context);

    return IconButton(
      icon: const Icon(Icons.arrow_back),
      tooltip: navigation.tab == 0 ? 'Your groups' : 'Back to Home',
      onPressed: navigation.back,
    );
  }
}
