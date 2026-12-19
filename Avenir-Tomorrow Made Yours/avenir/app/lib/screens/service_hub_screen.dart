import 'package:material_ui/material_ui.dart';

import '../widgets/image_tile.dart';

/// One choice inside a service, e.g. "Home loan" inside Loans.
class SubService {
  final String title;
  final String subtitle;
  final String? image;
  final VoidCallback onTap;

  const SubService({
    required this.title,
    required this.subtitle,
    required this.onTap,
    this.image,
  });
}

/// The page a service opens when it has more than one thing inside it:
/// a list of photo cards, one for each sub-service.
class ServiceHubScreen extends StatelessWidget {
  final String title;
  final String intro;
  final List<SubService> items;

  const ServiceHubScreen({
    super.key,
    required this.title,
    required this.intro,
    required this.items,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Padding(
            padding: const EdgeInsets.only(bottom: 16),
            child: Text(intro, style: const TextStyle(color: Colors.white70)),
          ),
          for (final item in items)
            ImageTile(
              title: item.title,
              subtitle: item.subtitle,
              image: item.image,
              onTap: item.onTap,
            ),
        ],
      ),
    );
  }
}
