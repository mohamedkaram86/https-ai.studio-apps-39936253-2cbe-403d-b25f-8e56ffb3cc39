import 'package:cloud_firestore/cloud_firestore.dart';

class PartAssignment {
  const PartAssignment({
    required this.id,
    required this.juzNumber,
    required this.userId,
    required this.status,
    this.completedAt,
  });

  final String id;
  final int juzNumber;
  final String userId;
  final String status;
  final DateTime? completedAt;

  factory PartAssignment.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data()!;
    return PartAssignment(
      id: doc.id,
      juzNumber: d['juzNumber'] as int,
      userId: d['userId'] as String? ?? '',
      status: d['status'] as String? ?? 'pending',
      completedAt: (d['completedAt'] as Timestamp?)?.toDate(),
    );
  }
}
