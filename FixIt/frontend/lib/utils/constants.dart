/// Fixed lists and name helpers shared by the whole app. Status, priority and category stay plain strings, exactly as the API sends them.
const statuses = ['OPEN', 'IN_PROGRESS', 'ON_HOLD', 'RESOLVED'];
const priorities = ['LOW', 'MEDIUM', 'HIGH'];
const categories = ['Plumbing', 'Electrical', 'Appliance', 'Carpentry', 'Painting', 'Pest Control', 'Air Conditioning', 'Cleaning', 'Other'];
const rooms = ['Kitchen', 'Bathroom', 'Bedroom', 'Living room', 'Balcony', 'Entrance', 'Utility area', 'Other'];

/// The fix-by target shown for each priority (the backend computes the real SLA from the same numbers).
const slaText = {'LOW': 'Fix within 7 days', 'MEDIUM': 'Fix within 3 days', 'HIGH': 'Fix within 24 hours'};

String statusLabel(String s) => switch (s) { 'OPEN' => 'OPEN', 'IN_PROGRESS' => 'IN PROGRESS', 'ON_HOLD' => 'ON HOLD', 'RESOLVED' => 'RESOLVED', _ => s };

/// "Air Conditioning" -> "air-conditioning" (asset file name).
String categorySlug(String c) => c.toLowerCase().replaceAll(' ', '-');
