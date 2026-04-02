import { doc, onSnapshot } from 'firebase/firestore';
import { firestore as db } from '../../services/firebaseClient';

export function subscribeToSosEvent(sosId, { onData, onError } = {}) {
  const unsubscribe = onSnapshot(
    doc(db, 'sos_events', sosId),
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
