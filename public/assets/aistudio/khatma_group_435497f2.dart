import 'package:cloud_firestore/cloud_firestore.dart';

class KhatmaGroup {
  const KhatmaGroup({
    required this.id,
    required this.name,
    required this.ownerId,
    required this.privacy,
    required this.frequency,
    required this.createdAt,
  });

  final String id;
  final String name;
  final String ownerId;
  final String privacy;
  final String frequency;
  final DateTime createdAt;

  factory KhatmaGroup.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data()!;
    return KhatmaGroup(
      id: doc.id,
      name: d['name'] as String? ?? '',
      ownerId: d['ownerId'] as String? ?? '',
      privacy: d['privacy'] as String? ?? 'private',
      frequency: d['frequency'] as String? ?? 'weekly',
      createdAt: (d['createdAt'] as Timestamp?)?.toDate() ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toMap() => {
    'name': name,
    'ownerId': ownerId,
    'privacy': privacy,
    'frequency': frequency,
    'createdAt': Timestamp.fromDate(createdAt),
  };
}
