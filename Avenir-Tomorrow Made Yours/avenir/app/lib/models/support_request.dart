/// A message the customer sent to the bank, as returned by GET /api/support.
class SupportRequest {
  final int ticketId;
  final String category;
  final String subject;
  final String message;
  final bool isResolved;
  final DateTime createdAt;

  const SupportRequest({
    required this.ticketId,
    required this.category,
    required this.subject,
    required this.message,
    required this.isResolved,
    required this.createdAt,
  });

  factory SupportRequest.fromJson(Map<String, dynamic> json) {
    return SupportRequest(
      ticketId: json['ticketId'] as int,
      category: json['category'] as String,
      subject: json['subject'] as String,
      message: json['message'] as String,
      isResolved: json['status'] == 'RESOLVED',
      createdAt: DateTime.parse(json['createdAt'] as String),
    );
  }
}
