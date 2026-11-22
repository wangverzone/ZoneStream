import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type { BookmarkItem, UserProfile } from '../types';

export function sanitizeFirestoreDocId(raw: string, fallback = 'doc'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 120);
  return cleaned.length >= 1 ? cleaned : fallback;
}

export function getVerifiedFirebaseUser() {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.uid || !fbUser.emailVerified) return null;
  return fbUser;
}

/**
 * Ensures `/users/{firebaseUid}` exists in Firestore with blueprint-valid bounds.
 * Required by the Master Gate rules before reading/writing subcollections.
 */
export async function ensureFirestoreUserDoc(profile?: UserProfile | null): Promise<string | null> {
  const fbUser = getVerifiedFirebaseUser();
  if (!fbUser) return null;

  const uid = fbUser.uid;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const nextName = String(profile?.name || fbUser.displayName || snap.data()?.name || 'ZoneStream Member')
        .trim()
        .slice(0, 60);
      const nextPhoto = String(profile?.photoUrl || fbUser.photoURL || '').slice(0, 450000);
      if (
        (nextName && nextName !== snap.data()?.name) ||
        (nextPhoto && nextPhoto !== snap.data()?.photoUrl)
      ) {
        try {
          await updateDoc(userRef, {
            name: nextName || 'ZoneStream Member',
            photoUrl: nextPhoto,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, userPath);
        }
      }
      return uid;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
    return null;
  }

  const displayUid = String(profile?.uid || '0000000')
    .replace(/\D/g, '')
    .padStart(7, '0')
    .slice(0, 7);

  try {
    await setDoc(userRef, {
      uid,
      displayUid,
      email: String(fbUser.email || profile?.email || 'member@zonestream.app').slice(0, 255),
      name: String(profile?.name || fbUser.displayName || 'ZoneStream Member')
        .trim()
        .slice(0, 60) || 'ZoneStream Member',
      photoUrl: String(profile?.photoUrl || fbUser.photoURL || '').slice(0, 450000),
      level: 1,
      exp: 0,
      isPremium: false,
      updatedAt: serverTimestamp(),
    });
    return uid;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, userPath);
    return null;
  }
}

/**
 * Sync a bookmark toggle to Firestore `/users/{uid}/bookmarks/{bookmarkId}`.
 */
export async function syncBookmarkToFirestore(
  item: Omit<BookmarkItem, 'addedAt'>,
  isAdding: boolean,
  profile?: UserProfile | null
): Promise<void> {
  const uid = await ensureFirestoreUserDoc(profile);
  if (!uid) return;

  const mediaType: 'anime' | 'donghua' = item.type === 'donghua' ? 'donghua' : 'anime';
  const bookmarkId = sanitizeFirestoreDocId(`${mediaType}_${item.id}`, 'bm');
  const docPath = `users/${uid}/bookmarks/${bookmarkId}`;
  const ref = doc(db, 'users', uid, 'bookmarks', bookmarkId);

  if (!isAdding) {
    try {
      await deleteDoc(ref);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, docPath);
    }
    return;
  }

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        title: String(item.title || 'Untitled').trim().slice(0, 160) || 'Untitled',
        poster: String(item.poster || '').slice(0, 2000),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid,
        mediaId: String(item.id || bookmarkId).trim().slice(0, 128) || bookmarkId,
        mediaType,
        title: String(item.title || 'Untitled').trim().slice(0, 160) || 'Untitled',
        poster: String(item.poster || '').slice(0, 2000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}
