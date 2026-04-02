import { doc, onSnapshot } from 'firebase/firestore';
import { db } from './firebaseClient';

export function subscribeToSosEvent(sosId, { onData, onError } = {}) {
  if (!sosId) return () => {};

  const ref = doc(db, 'sos_events', sosId);

  const unsubscribe = onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onError?.(new Error('SOS document no longer exists'));
        return;
      }

      onData?.({ id: snap.id, ...snap.data() });
    },
    (err) => {
      onError?.(err);
    }
  );

  return unsubscribe;
}