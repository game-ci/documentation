import React from 'react';
import 'firebase/auth';
import 'firebase/firestore';
import { FirebaseAppProvider } from 'reactfire';
import { Toaster } from 'react-hot-toast';
import config from '@site/src/core/config';
import Versions from '@site/src/components/docs/versions/versions';

export default function VersionsApp(): React.JSX.Element {
  return (
    <FirebaseAppProvider firebaseConfig={config.firebase}>
      <Toaster />
      <Versions />
    </FirebaseAppProvider>
  );
}
