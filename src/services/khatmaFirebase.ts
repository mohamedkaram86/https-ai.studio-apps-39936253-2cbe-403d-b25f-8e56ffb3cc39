import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface CloudGroupItem {
  id: string;
  name: string;
  founderId: string;
  founderName: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'custom';
  privacy: 'private' | 'public';
  memberIds: string[];
  memberNames: string[];
  completedParts: number;
  totalParts: number;
}

export interface CloudJuzAssignment {
  juz: number;
  assignee: string;
  assigneeUid: string;
  completed: boolean;
}

export interface CloudGroupNotification {
  id: string;
  groupId: string;
  groupName: string;
  founderId: string;
  senderId: string;
  title: string;
  body: string;
  audienceLabel: string;
  targetJuz: number;
  read: boolean;
  timeLabel: string;
}

export interface CloudUserPrivateSettings {
  lastSurah: number;
  lastAyah: number;
  lastPage: number;
  pagesRead: number;
  bookmarks: number[];
  notificationsEnabled: boolean;
}

function clampStr(val: string, maxLen: number, fallback = ''): string {
  const trimmed = val.trim();
  return (trimmed || fallback).slice(0, maxLen);
}

function padJuzId(juz: number): string {
  return `juz_${String(juz).padStart(2, '0')}`;
}

export async function ensureUserDocs(user: User): Promise<void> {
  const uid = user.uid;
  const displayName = clampStr(user.displayName || 'مستخدم ختمة', 80, 'مستخدم ختمة');
  const userPath = `users/${uid}`;
  const settingsPath = `users/${uid}/private/settings`;

  try {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid,
        displayName,
        ...(user.photoURL ? { photoURL: clampStr(user.photoURL, 512) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName,
        ...(user.photoURL ? { photoURL: clampStr(user.photoURL, 512) } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  try {
    const settingsRef = doc(db, 'users', uid, 'private', 'settings');
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      await setDoc(settingsRef, {
        uid,
        ...(user.email ? { email: clampStr(user.email, 200) } : {}),
        lastSurah: 1,
        lastAyah: 1,
        lastPage: 1,
        pagesRead: 0,
        bookmarks: [],
        notificationsEnabled: true,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, settingsPath);
  }
}

export function subscribeUserPrivateSettings(
  uid: string,
  onData: (settings: CloudUserPrivateSettings) => void
): () => void {
  const path = `users/${uid}/private/settings`;
  const ref = doc(db, 'users', uid, 'private', 'settings');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      onData({
        lastSurah: typeof d.lastSurah === 'number' ? d.lastSurah : 1,
        lastAyah: typeof d.lastAyah === 'number' ? d.lastAyah : 1,
        lastPage: typeof d.lastPage === 'number' ? d.lastPage : 1,
        pagesRead: typeof d.pagesRead === 'number' ? d.pagesRead : 0,
        bookmarks: Array.isArray(d.bookmarks)
          ? d.bookmarks.filter((n): n is number => typeof n === 'number').slice(0, 100)
          : [],
        notificationsEnabled:
          typeof d.notificationsEnabled === 'boolean' ? d.notificationsEnabled : true,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveUserPrivateSettings(
  uid: string,
  partial: Partial<CloudUserPrivateSettings>
): Promise<void> {
  const path = `users/${uid}/private/settings`;
  const ref = doc(db, 'users', uid, 'private', 'settings');
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof partial.lastSurah === 'number') {
    payload.lastSurah = Math.max(1, Math.min(114, Math.round(partial.lastSurah)));
  }
  if (typeof partial.lastAyah === 'number') {
    payload.lastAyah = Math.max(1, Math.min(286, Math.round(partial.lastAyah)));
  }
  if (typeof partial.lastPage === 'number') {
    payload.lastPage = Math.max(1, Math.min(604, Math.round(partial.lastPage)));
  }
  if (typeof partial.pagesRead === 'number') {
    payload.pagesRead = Math.max(0, Math.min(1000000, Math.round(partial.pagesRead)));
  }
  if (Array.isArray(partial.bookmarks)) {
    payload.bookmarks = partial.bookmarks.slice(0, 100);
  }
  if (typeof partial.notificationsEnabled === 'boolean') {
    payload.notificationsEnabled = partial.notificationsEnabled;
  }

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserGroups(
  uid: string,
  onData: (groups: CloudGroupItem[]) => void,
  onError?: (error: Error) => void
): () => void {
  const path = 'groups';
  const q = query(
    collection(db, 'groups'),
    where('memberIds', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CloudGroupItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          founderId: String(data.founderId || ''),
          founderName: String(data.founderName || ''),
          frequency: (data.frequency as CloudGroupItem['frequency']) || 'weekly',
          privacy: (data.privacy as CloudGroupItem['privacy']) || 'private',
          memberIds: Array.isArray(data.memberIds) ? data.memberIds : [],
          memberNames: Array.isArray(data.memberNames) ? data.memberNames : [],
          completedParts: Number(data.completedParts || 0),
          totalParts: Number(data.totalParts || 30),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribePublicGroups(
  onData: (groups: CloudGroupItem[]) => void,
  onError?: (error: Error) => void
): () => void {
  const path = 'groups';
  const q = query(
    collection(db, 'groups'),
    where('privacy', '==', 'public')
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CloudGroupItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          founderId: String(data.founderId || ''),
          founderName: String(data.founderName || ''),
          frequency: (data.frequency as CloudGroupItem['frequency']) || 'weekly',
          privacy: (data.privacy as CloudGroupItem['privacy']) || 'public',
          memberIds: Array.isArray(data.memberIds) ? data.memberIds : [],
          memberNames: Array.isArray(data.memberNames) ? data.memberNames : [],
          completedParts: Number(data.completedParts || 0),
          totalParts: Number(data.totalParts || 30),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeSingleGroup(
  groupId: string,
  onData: (group: CloudGroupItem | null) => void,
  onError?: (error: Error) => void
): () => void {
  const path = `groups/${groupId}`;
  const ref = doc(db, 'groups', groupId);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      onData({
        id: snap.id,
        name: String(data.name || ''),
        founderId: String(data.founderId || ''),
        founderName: String(data.founderName || ''),
        frequency: (data.frequency as CloudGroupItem['frequency']) || 'weekly',
        privacy: (data.privacy as CloudGroupItem['privacy']) || 'public',
        memberIds: Array.isArray(data.memberIds) ? data.memberIds : [],
        memberNames: Array.isArray(data.memberNames) ? data.memberNames : [],
        completedParts: Number(data.completedParts || 0),
        totalParts: Number(data.totalParts || 30),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeGroupAssignments(
  groupId: string,
  options: { isPublic: boolean; founderId?: string; currentUid?: string },
  onData: (assignments: CloudJuzAssignment[]) => void,
  onError?: (error: Error) => void
): () => void {
  const path = `groups/${groupId}/assignments`;

  // Public groups & group founders can stream directly via Firestore list rules without composite indexes
  if (options.isPublic || (options.currentUid && options.founderId === options.currentUid)) {
    const q = options.isPublic
      ? query(
          collection(db, 'groups', groupId, 'assignments'),
          where('groupPrivacy', '==', 'public')
        )
      : query(
          collection(db, 'groups', groupId, 'assignments'),
          where('founderId', '==', options.currentUid!)
        );

    return onSnapshot(
      q,
      (snap) => {
        const items: CloudJuzAssignment[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              juz: Number(data.juz || 1),
              assignee: String(data.assignee || ''),
              assigneeUid: String(data.assigneeUid || ''),
              completed: Boolean(data.completed),
            };
          })
          .sort((a, b) => a.juz - b.juz);
        onData(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );
  }

  // Non-founder members of a private group load each Juz via allowed point-gets
  let cancelled = false;
  const loadPrivateAssignments = async () => {
    try {
      const snaps = await Promise.all(
        Array.from({ length: 30 }, (_, idx) =>
          getDoc(doc(db, 'groups', groupId, 'assignments', padJuzId(idx + 1)))
        )
      );
      if (cancelled) return;
      const items: CloudJuzAssignment[] = snaps
        .filter((s) => s.exists())
        .map((s) => {
          const data = s.data()!;
          return {
            juz: Number(data.juz || 1),
            assignee: String(data.assignee || ''),
            assigneeUid: String(data.assigneeUid || ''),
            completed: Boolean(data.completed),
          };
        })
        .sort((a, b) => a.juz - b.juz);
      onData(items);
    } catch (error) {
      if (cancelled) return;
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  };

  loadPrivateAssignments();
  const intervalId = window.setInterval(loadPrivateAssignments, 12000);
  return () => {
    cancelled = true;
    window.clearInterval(intervalId);
  };
}

export function subscribeGroupNotifications(
  groupId: string,
  uid: string,
  onData: (items: CloudGroupNotification[]) => void
): () => void {
  const path = `groups/${groupId}/notifications`;
  const q = query(
    collection(db, 'groups', groupId, 'notifications'),
    where('visibleToUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: CloudGroupNotification[] = snap.docs.map((d) => {
        const data = d.data();
        const created = data.createdAt?.toDate ? data.createdAt.toDate() : null;
        return {
          id: d.id,
          groupId: String(data.groupId || groupId),
          groupName: String(data.groupName || ''),
          founderId: String(data.founderId || ''),
          senderId: String(data.senderId || ''),
          title: String(data.title || ''),
          body: String(data.body || ''),
          audienceLabel: String(data.audienceLabel || ''),
          targetJuz: Number(data.targetJuz || 0),
          read: Boolean(data.read),
          timeLabel: created
            ? created.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
            : 'الآن',
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // already logged by handleFirestoreError
      }
    }
  );
}

export async function createGroupInFirestore(params: {
  user: User;
  name: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'custom';
  privacy: 'private' | 'public';
  assignments: { juz: number; assignee: string; assigneeUid?: string; completed: boolean }[];
}): Promise<string> {
  const { user, name, frequency, privacy, assignments } = params;
  const groupId = `grp_${Date.now()}`;
  const defaultDisplay = user.displayName || user.email?.split('@')[0] || 'مؤسس المجموعة';
  const founderName = clampStr(defaultDisplay, 80, 'مؤسس المجموعة');
  const participantNames = assignments
    .map((a) => clampStr(a.assignee, 80, ''))
    .filter((n) => n && n !== 'متاح للحجز' && n !== 'بانتظار الإسناد');
  const uniqueNames = Array.from(new Set([founderName, ...participantNames])).slice(0, 30);

  const path = `groups/${groupId}`;
  try {
    const batch = writeBatch(db);
    const groupRef = doc(db, 'groups', groupId);
    batch.set(groupRef, {
      name: clampStr(name, 100, 'ختمة جماعية'),
      founderId: user.uid,
      founderName,
      frequency,
      privacy,
      memberIds: [user.uid],
      memberNames: uniqueNames,
      completedParts: 0,
      totalParts: 30,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const memberRef = doc(db, 'groups', groupId, 'members', user.uid);
    batch.set(memberRef, {
      userId: user.uid,
      founderId: user.uid,
      displayName: founderName,
      role: 'founder',
      joinedAt: serverTimestamp(),
    });

    for (const part of assignments.slice(0, 30)) {
      const assignRef = doc(db, 'groups', groupId, 'assignments', padJuzId(part.juz));
      batch.set(assignRef, {
        groupId,
        founderId: user.uid,
        groupPrivacy: privacy,
        juz: part.juz,
        assignee: clampStr(part.assignee, 80, 'متاح للحجز'),
        assigneeUid: part.assigneeUid || '',
        completed: Boolean(part.completed),
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return groupId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function joinPublicGroupInFirestore(
  groupId: string,
  user: User
): Promise<boolean> {
  const path = `groups/${groupId}`;
  try {
    const groupRef = doc(db, 'groups', groupId);
    const snap = await getDoc(groupRef);
    if (!snap.exists()) return false;
    const data = snap.data();
    const memberIds: string[] = Array.isArray(data.memberIds) ? data.memberIds : [];
    if (data.founderId === user.uid || memberIds.includes(user.uid)) {
      return true;
    }
    if (data.privacy !== 'public') {
      return false;
    }
    const displayName = clampStr(
      user.displayName || user.email?.split('@')[0] || 'مشارك',
      80,
      'مشارك'
    );
    const memberNames: string[] = Array.isArray(data.memberNames) ? data.memberNames : [];
    const nextMemberIds = Array.from(new Set([...memberIds, user.uid])).slice(0, 30);
    const nextMemberNames = Array.from(new Set([...memberNames, displayName])).slice(0, 30);

    const batch = writeBatch(db);
    batch.set(doc(db, 'groups', groupId, 'members', user.uid), {
      userId: user.uid,
      founderId: String(data.founderId || ''),
      displayName,
      role: 'member',
      joinedAt: serverTimestamp(),
    });
    batch.update(groupRef, {
      memberIds: nextMemberIds,
      memberNames: nextMemberNames,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return true;
  } catch {
    return false;
  }
}

export async function toggleJuzInFirestore(params: {
  user: User;
  group: CloudGroupItem;
  juzNumber: number;
  assigneeName: string;
  assigneeUid: string;
  nextCompleted: boolean;
  nextDoneCount: number;
}): Promise<void> {
  const { user, group, juzNumber, assigneeName, assigneeUid, nextCompleted, nextDoneCount } = params;
  const assignId = padJuzId(juzNumber);
  const path = `groups/${group.id}/assignments/${assignId}`;

  try {
    const batch = writeBatch(db);
    const assignRef = doc(db, 'groups', group.id, 'assignments', assignId);
    const userDisplay = clampStr(
      user.displayName || user.email?.split('@')[0] || 'مشارك',
      80,
      'مشارك'
    );
    const isFounder = group.founderId === user.uid;
    const isUnclaimed =
      !assigneeUid || assigneeName === 'متاح للحجز' || assigneeName === 'بانتظار الإسناد';
    const isAlreadyMember = isFounder || group.memberIds.includes(user.uid);

    if (!isAlreadyMember && group.privacy === 'public' && group.memberIds.length < 30) {
      batch.set(doc(db, 'groups', group.id, 'members', user.uid), {
        userId: user.uid,
        founderId: group.founderId,
        displayName: userDisplay,
        role: 'member',
        joinedAt: serverTimestamp(),
      });
    }

    batch.update(assignRef, {
      ...(isUnclaimed ? { assignee: userDisplay } : {}),
      assigneeUid: user.uid,
      completed: nextCompleted,
      updatedByUid: user.uid,
      updatedAt: serverTimestamp(),
    });

    const groupRef = doc(db, 'groups', group.id);
    const nextMemberIds =
      !isAlreadyMember && group.privacy === 'public' && group.memberIds.length < 30
        ? Array.from(new Set([...group.memberIds, user.uid])).slice(0, 30)
        : group.memberIds;
    const nextMemberNames =
      !isAlreadyMember && group.privacy === 'public'
        ? Array.from(new Set([...group.memberNames, userDisplay])).slice(0, 30)
        : group.memberNames;

    batch.update(groupRef, {
      ...(nextMemberIds !== group.memberIds
        ? { memberIds: nextMemberIds, memberNames: nextMemberNames }
        : {}),
      completedParts: Math.max(0, Math.min(30, nextDoneCount)),
      updatedAt: serverTimestamp(),
    });

    if (nextCompleted) {
      const notifId = `notif_${Date.now()}_${juzNumber}`;
      const notifRef = doc(db, 'groups', group.id, 'notifications', notifId);
      const visible = Array.from(new Set([group.founderId, user.uid, ...nextMemberIds])).slice(0, 30);
      batch.set(notifRef, {
        groupId: group.id,
        groupName: clampStr(group.name, 100),
        founderId: group.founderId,
        senderId: user.uid,
        title: clampStr(`أتم ${isUnclaimed ? userDisplay : assigneeName} الجزء ${juzNumber} ✅`, 120),
        body: clampStr(
          `تم تسجيل «تم القراءة» للجزء ${juzNumber} (${nextDoneCount} / 30 مكتملاً).`,
          400
        ),
        audienceLabel: clampStr(`إشعار تلقائي لمؤسس المجموعة: ${group.founderName}`, 120),
        targetJuz: juzNumber,
        read: false,
        visibleToUids: visible,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function sendGroupNotificationInFirestore(params: {
  user: User;
  group: CloudGroupItem;
  title: string;
  body: string;
  audienceLabel: string;
  targetJuz?: number;
}): Promise<void> {
  const { user, group, title, body, audienceLabel, targetJuz = 0 } = params;
  const notifId = `notif_${Date.now()}`;
  const path = `groups/${group.id}/notifications/${notifId}`;
  const visible = Array.from(new Set([group.founderId, user.uid, ...group.memberIds])).slice(0, 30);

  try {
    await setDoc(doc(db, 'groups', group.id, 'notifications', notifId), {
      groupId: group.id,
      groupName: clampStr(group.name, 100),
      founderId: group.founderId,
      senderId: user.uid,
      title: clampStr(title, 120),
      body: clampStr(body, 400),
      audienceLabel: clampStr(audienceLabel, 120),
      targetJuz: Math.max(0, Math.min(30, targetJuz)),
      read: false,
      visibleToUids: visible,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationReadInFirestore(
  groupId: string,
  notifId: string
): Promise<void> {
  const path = `groups/${groupId}/notifications/${notifId}`;
  try {
    await updateDoc(doc(db, 'groups', groupId, 'notifications', notifId), {
      read: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
