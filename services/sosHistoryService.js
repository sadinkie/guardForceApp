import { collection, getDocs, orderBy, query, where } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from './firebaseClient';
import { getGuestUserId } from './deviceIdentity';

export async function getEffectiveUserId() {
  const user = getAuth().currentUser;
  if (user?.uid) {
    return user.uid;
  }

  const guestUserId = await getGuestUserId();
  if (typeof guestUserId !== 'string' || guestUserId.trim().length === 0) {
    return null;
  }

  const trimmed = guestUserId.trim();
  return trimmed.startsWith('guest:') ? trimmed : `guest:${trimmed}`;
}

export async function getUserSosHistory(userId) {
  const effectiveUserId = userId || (await getEffectiveUserId());

  if (!effectiveUserId) {
    return [];
  }

  console.log('SOSHistory effectiveUserId', effectiveUserId);

  const sosEventsRef = collection(db, 'sos_events');
  const sosHistoryQuery = query(
    sosEventsRef,
    where('userId', '==', effectiveUserId),
    orderBy('createdAt', 'desc'),
  );

  const snapshot = await getDocs(sosHistoryQuery);

  return snapshot.docs.map((doc) => {
    const data = doc.data() || {};

    return {
      id: doc.id,
      sosId: doc.id,
      userId: data.userId ?? null,
      authMode: data.authMode ?? null,
      status: data.status ?? null,
      createdAt: data.createdAt ?? null,
      lastUpdatedAt: data.lastUpdatedAt ?? null,
      deliverySummary: data.deliverySummary ?? null,
      location: data.location ?? null,
      smsSent: data.smsSent,
      smsSuccessCount: data.smsSuccessCount,
      smsSentAt: data.smsSentAt ?? null,
      smsLastErrors: Array.isArray(data.smsLastErrors) ? data.smsLastErrors : null,
    };
  });
}