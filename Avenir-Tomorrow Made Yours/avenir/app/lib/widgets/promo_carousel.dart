import 'dart:async';

import 'package:material_ui/material_ui.dart';

/// One card of the carousel.
class PromoItem {
  final String title;
  final String subtitle;
  final IconData icon;
  final List<Color> colors; // shown when there is no picture
  final String? image; // an asset path; the picture sits behind the text
  final VoidCallback onTap;

  const PromoItem({
    this.image,
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.colors,
    required this.onTap,
  });
}

/// Cards that slide by themselves every few seconds. Touching them stops the
/// automatic sliding until the finger lifts; the dots show where you are.
class PromoCarousel extends StatefulWidget {
  final List<PromoItem> items;
  final Duration interval;

  const PromoCarousel({
    super.key,
    required this.items,
    this.interval = const Duration(seconds: 4),
  });

  @override
  State<PromoCarousel> createState() => _PromoCarouselState();
}

class _PromoCarouselState extends State<PromoCarousel> {
  final _controller = PageController(viewportFraction: 0.92);
  Timer? _timer;
  int _page = 0;

  @override
  void initState() {
    super.initState();
    _start();
  }

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  void _start() {
    _timer?.cancel();
    _timer = Timer.periodic(widget.interval, (_) {
      if (!_controller.hasClients || widget.items.isEmpty) return;
      final next = (_page + 1) % widget.items.length; // wraps to the first card
      _controller.animateToPage(
        next,
        duration: const Duration(milliseconds: 500),
        curve: Curves.easeInOut,
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        SizedBox(
          height: 130,
          // Pause while a finger is down, start again when it lifts
          child: Listener(
            onPointerDown: (_) => _timer?.cancel(),
            onPointerUp: (_) => _start(),
            onPointerCancel: (_) => _start(),
            child: PageView.builder(
              controller: _controller,
              itemCount: widget.items.length,
              onPageChanged: (i) => setState(() => _page = i),
              itemBuilder: (context, i) => _Slide(widget.items[i]),
            ),
          ),
        ),
        const SizedBox(height: 8),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            for (var i = 0; i < widget.items.length; i++)
              AnimatedContainer(
                duration: const Duration(milliseconds: 250),
                margin: const EdgeInsets.symmetric(horizontal: 3),
                height: 6,
                width: i == _page ? 18 : 6,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(3),
                  color: i == _page ? Colors.white : Colors.white30,
                ),
              ),
          ],
        ),
      ],
    );
  }
}

class _Slide extends StatelessWidget {
  final PromoItem item;

  const _Slide(this.item);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: item.onTap,
        child: Container(
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: item.colors,
            ),
          ),
          child: Stack(
            fit: StackFit.expand,
            children: [
              if (item.image != null) ...[
                Image.asset(item.image!, fit: BoxFit.cover),
                // Dark on the left, so the white text can always be read
                DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [
                        Colors.black.withValues(alpha: 0.8),
                        Colors.black.withValues(alpha: 0.15),
                      ],
                    ),
                  ),
                ),
              ] else
              // With no picture, a big faded icon fills the corner
              Positioned(
                right: -14,
                bottom: -18,
                child: Icon(
                  item.icon,
                  size: 120,
                  color: Colors.white.withValues(alpha: 0.18),
                ),
              ),
              Padding(
                padding: EdgeInsets.fromLTRB(20, 16, item.image == null ? 110 : 90, 16),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.bold,
                        color: Colors.white,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      item.subtitle,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 12, color: Colors.white70),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
