/// A service provider (salon, repair shop...) with its live slot and queue summary.
class Venue {
  final int id, reviewCount, fee, durationMinutes, openHour, closeHour, queueWaiting, queueWaitMinutes;
  final String name, category, description, area, address, imageSlug;
  final double rating;
  final DateTime? nextAvailable; // soonest free appointment slot; null when fully booked

  const Venue({
    required this.id, required this.name, required this.category, required this.description, required this.area,
    required this.address, required this.rating, required this.reviewCount, required this.fee, required this.durationMinutes,
    required this.openHour, required this.closeHour, required this.imageSlug, this.nextAvailable,
    required this.queueWaiting, required this.queueWaitMinutes,
  });

  factory Venue.fromJson(Map<String, dynamic> j) => Venue(
        id: j['id'], name: j['name'], category: j['category'], description: j['description'], area: j['area'],
        address: j['address'], rating: (j['rating'] as num).toDouble(), reviewCount: j['reviewCount'], fee: j['fee'],
        durationMinutes: j['durationMinutes'], openHour: j['openHour'], closeHour: j['closeHour'], imageSlug: j['imageSlug'] ?? '',
        nextAvailable: j['nextAvailable'] == null ? null : DateTime.parse(j['nextAvailable']),
        queueWaiting: j['queueWaiting'], queueWaitMinutes: j['queueWaitMinutes'],
      );

  String get photo => 'assets/images/providers/$imageSlug.jpg';
}
