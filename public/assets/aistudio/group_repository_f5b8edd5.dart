import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:uuid/uuid.dart';

class GroupRepository {
  GroupRepository({
    FirebaseFirestore? firestore,
    FirebaseAuth? auth,
  }) : _db = firestore ?? FirebaseFirestore.instance,
       _auth = auth ?? FirebaseAuth.instance;

  final FirebaseFirestore _db;
  final FirebaseAuth _auth;
  final _uuid = const Uuid();

  String get _uid {
    final id = _auth.currentUser?.uid;
    if (id == null) throw StateError('يجب تسجيل الدخول أولاً');
    return id;
  }

  Stream<QuerySnapshot<Map<String, dynamic>>> watchMyGroups() {
    return _db.collection('groupMembers')
        .where('userId', isEqualTo: _uid)
        .where('status', isEqualTo: 'active')
        .snapshots();
  }

  Future<String> createGroup({
    required String name,
    required String frequency,
    required String privacy,
  }) async {
    final groupRef = _db.collection('groups').doc();
    final batch = _db.batch();
    final now = FieldValue.serverTimestamp();

    batch.set(groupRef, {
      'name': name.trim(),
      'description': '',
      'ownerId': _uid,
      'privacy': privacy,
      'frequency': frequency,
      'memberCount': 1,
      'createdAt': now,
      'updatedAt': now,
      'status': 'active',
    });

    batch.set(_db.collection('groupMembers').doc('${groupRef.id}_$_uid'), {
      'groupId': groupRef.id,
      'userId': _uid,
      'role': 'owner',
      'status': 'active',
      'joinedAt': now,
    });

    return _db.runTransaction((tx) async {
      tx.set(groupRef, {
        'name': name.trim(),
        'description': '',
        'ownerId': _uid,
        'privacy': privacy,
        'frequency': frequency,
        'memberCount': 1,
        'createdAt': now,
        'updatedAt': now,
        'status': 'active',
      });
      tx.set(_db.collection('groupMembers').doc('${groupRef.id}_$_uid'), {
        'groupId': groupRef.id,
        'userId': _uid,
        'role': 'owner',
        'status': 'active',
        'joinedAt': now,
      });
      return groupRef.id;
    });
  }

  Future<String> createKhatma({
    required String groupId,
    required String title,
    required String frequency,
    required DateTime startAt,
    required DateTime endAt,
  }) async {
    final ref = _db.collection('khatmaRuns').doc();
    await _db.runTransaction((tx) async {
      final group = await tx.get(_db.collection('groups').doc(groupId));
      if (!group.exists || group.data()?['ownerId'] != _uid) {
        throw StateError('غير مصرح بإنشاء ختمة لهذه المجموعة');
      }
      tx.set(ref, {
        'groupId': groupId,
        'title': title,
        'frequency': frequency,
        'startAt': Timestamp.fromDate(startAt.toUtc()),
        'endAt': Timestamp.fromDate(endAt.toUtc()),
        'status': 'active',
        'completedParts': 0,
        'totalParts': 30,
        'createdBy': _uid,
        'createdAt': FieldValue.serverTimestamp(),
      });
    });
    return ref.id;
  }

  /// Assigns all 30 juz fairly. Existing assignments are not overwritten.
  /// For production, run this in a trusted Cloud Function to prevent client abuse.
  Future<void> distributeParts({
    required String runId,
    required List<String> memberIds,
  }) async {
    if (memberIds.isEmpty) throw ArgumentError('لا يوجد مشاركون');
    final unique = memberIds.toSet().toList()..sort();
    final runRef = _db.collection('khatmaRuns').doc(runId);
    final assignmentCol = runRef.collection('assignments');

    await _db.runTransaction((tx) async {
      final runSnap = await tx.get(runRef);
      if (!runSnap.exists) throw StateError('الختمة غير موجودة');

      final existing = await tx.get(assignmentCol);
      if (existing.docs.isNotEmpty) {
        throw StateError('تم توزيع أجزاء هذه الختمة بالفعل');
      }

      final base = 30 ~/ unique.length;
      final remainder = 30 % unique.length;
      var juz = 1;
      for (var i = 0; i < unique.length && juz <= 30; i++) {
        final count = base + (i < remainder ? 1 : 0);
        for (var j = 0; j < count; j++) {
          final ref = assignmentCol.doc('juz_$juz');
          tx.set(ref, {
            'juzNumber': juz,
            'userId': unique[i],
            'status': 'pending',
            'assignedAt': FieldValue.serverTimestamp(),
          });
          juz++;
        }
      }
    });
  }

  Future<void> completePart({
    required String runId,
    required int juzNumber,
  }) async {
    final ref = _db.collection('khatmaRuns').doc(runId)
        .collection('assignments').doc('juz_$juzNumber');
    await _db.runTransaction((tx) async {
      final snap = await tx.get(ref);
      if (!snap.exists) throw StateError('الجزء غير مسند');
      final data = snap.data()!;
      if (data['userId'] != _uid) {
        throw StateError('هذا الجزء غير مخصص لحسابك');
      }
      if (data['status'] == 'completed') return;
      tx.update(ref, {
        'status': 'completed',
        'completedAt': FieldValue.serverTimestamp(),
      });
    });
  }
}
