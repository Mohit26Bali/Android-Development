import 'slot.dart';

enum DayPart { morning, afternoon, evening }

/// One day's slots arranged for display: only slots that have not passed, split into morning / afternoon / evening.
class SlotsOfDay {
  final List<Slot> visible;
  const SlotsOfDay(this.visible);

  int get free => visible.where((s) => s.available).length;
  bool get isEmpty => visible.isEmpty; // closed for the day
  bool get fullyBooked => visible.isNotEmpty && free == 0;

  List<Slot> part(DayPart p) => visible.where((s) => switch (p) {
        DayPart.morning => s.start.hour < 12,
        DayPart.afternoon => s.start.hour >= 12 && s.start.hour < 17,
        DayPart.evening => s.start.hour >= 17,
      }).toList();
}
