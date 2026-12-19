import 'package:avenir_app/widgets/promo_carousel.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('the carousel slides by itself, wraps round, and cards are tappable', (
    tester,
  ) async {
    var tapped = '';
    PromoItem item(String title) => PromoItem(
      title: title,
      subtitle: 'sub $title',
      icon: Icons.star,
      colors: const [Colors.blue, Colors.black],
      onTap: () => tapped = title,
    );

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: PromoCarousel(
            items: [item('One'), item('Two'), item('Three')],
            interval: const Duration(seconds: 2),
          ),
        ),
      ),
    );
    expect(find.text('One'), findsOneWidget);

    // Let it run for several intervals and note which card is showing each time
    // Neighbouring cards peek in at the edges, so take the one nearest the middle
    String centred() {
      final middle = tester.view.physicalSize.width / tester.view.devicePixelRatio / 2;
      String? best;
      var bestGap = double.infinity;
      for (final title in ['One', 'Two', 'Three']) {
        if (find.text(title).evaluate().isEmpty) continue;
        final gap = (tester.getCenter(find.text(title)).dx - middle).abs();
        if (gap < bestGap) {
          bestGap = gap;
          best = title;
        }
      }
      return best!;
    }

    final seen = <String>[];
    for (var i = 0; i < 8; i++) {
      await tester.pump(const Duration(seconds: 2));
      await tester.pump(const Duration(milliseconds: 700)); // the slide itself
      seen.add(centred());
    }
    // It moved on by itself, in order, and wrapped from the last card to the first
    expect(seen.first, 'Two'); // moved on without anyone touching it
    expect(seen, contains('Three'));
    // ...and after the last card it came round to the first again
    expect(seen.indexOf('Three'), lessThan(seen.lastIndexOf('One')));

    final showing = centred();
    await tester.tap(find.text(showing));
    expect(tapped, showing);

    // Removing the widget stops the timer, so nothing is left running
    await tester.pumpWidget(const SizedBox());
  });
}
