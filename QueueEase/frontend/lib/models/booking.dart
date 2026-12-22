/// An appointment. `canCancel` is decided by the backend (status BOOKED and not started yet).
class Booking {
  final int id, providerId, slotId, fee;
  final String reference, status, providerName, providerCategory, providerArea, providerAddress, imageSlug, customerName, mobile;
  final String? note;
  final DateTime start, end, createdAt;
  final DateTime? cancelledAt;
  final bool canCancel;

  const Booking({
    required this.id, required this.reference, required this.status, required this.providerId, required this.providerName,
    required this.providerCategory, required this.providerArea, required this.providerAddress, required this.imageSlug,
    required this.fee, required this.slotId, required this.start, required this.end, required this.customerName,
    required this.mobile, this.note, required this.createdAt, this.cancelledAt, required this.canCancel,
  });

  factory Booking.fromJson(Map<String, dynamic> j) => Booking(
        id: j['id'], reference: j['reference'], status: j['status'], providerId: j['providerId'], providerName: j['providerName'],
        providerCategory: j['providerCategory'], providerArea: j['providerArea'], providerAddress: j['providerAddress'],
        imageSlug: j['imageSlug'] ?? '', fee: j['fee'], slotId: j['slotId'], start: DateTime.parse(j['startTime']),
        end: DateTime.parse(j['endTime']), customerName: j['customerName'], mobile: j['mobile'], note: j['note'],
        createdAt: DateTime.parse(j['createdAt']), cancelledAt: j['cancelledAt'] == null ? null : DateTime.parse(j['cancelledAt']),
        canCancel: j['canCancel'],
      );

  bool get cancelled => status == 'CANCELLED';
  // "Upcoming" = booked and not yet finished; "past" = booked but over. Cancelled bookings get their own tab.
  bool get upcoming => !cancelled && end.isAfter(DateTime.now());
  bool get past => !cancelled && !end.isAfter(DateTime.now());
  String get photo => 'assets/images/providers/$imageSlug.jpg';
}
