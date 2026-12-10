import React from 'react';
import { collection, orderBy, query } from 'firebase/firestore';
import { useFirestore, useFirestoreCollectionData } from 'reactfire';
import isServer from '@site/src/core/is-server';
import ImageVersions from '@site/src/components/docs/versions/image-versions';

const Versions = () => {
  const loading = <p>Fetching versions...</p>;
  if (isServer()) return loading;

  const repoVersions = query(
    collection(useFirestore(), 'repoVersions'),
    orderBy('major', 'desc'),
    orderBy('minor', 'desc'),
    orderBy('patch', 'desc'),
  );

  const { status, data } = useFirestoreCollectionData(repoVersions, { idField: 'NO_ID_FIELD' });

  return status === 'loading' ? loading : <ImageVersions versions={data} />;
};

export default Versions;
