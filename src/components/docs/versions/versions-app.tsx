import React, { useMemo } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  indexedDBLocalPersistence,
  initializeAuth,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { AuthProvider, FirebaseAppProvider, FirestoreProvider, useFirebaseApp } from 'reactfire';
import { Toaster } from 'react-hot-toast';
import config from '@site/src/core/config';
import Versions from '@site/src/components/docs/versions/versions';

const FirebaseServices = ({ children }: { children: React.ReactNode }) => {
  const app = useFirebaseApp();
  const firestore = useMemo(() => getFirestore(app), [app]);
  // Without a popup resolver, auth loads no sign-in iframe for visitors; sign in passes one.
  const auth = useMemo(
    () =>
      initializeAuth(app, {
        persistence: [
          indexedDBLocalPersistence,
          browserLocalPersistence,
          browserSessionPersistence,
        ],
      }),
    [app],
  );

  return (
    <FirestoreProvider sdk={firestore}>
      <AuthProvider sdk={auth}>{children}</AuthProvider>
    </FirestoreProvider>
  );
};

export default function VersionsApp(): React.JSX.Element {
  return (
    <FirebaseAppProvider firebaseConfig={config.firebase}>
      <FirebaseServices>
        <Toaster />
        <Versions />
      </FirebaseServices>
    </FirebaseAppProvider>
  );
}
