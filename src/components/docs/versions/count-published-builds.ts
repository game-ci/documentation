import { collection, getCountFromServer, query, where, type Firestore } from 'firebase/firestore';

/** How many builds of a repo version are published, counted by Firestore without downloading them. */
export const countPublishedBuilds = async (
  firestore: Firestore,
  repoVersion: string,
): Promise<number> => {
  const published = query(
    collection(firestore, 'ciBuilds'),
    where('buildInfo.repoVersion', '==', repoVersion),
    where('status', '==', 'published'),
  );
  const snapshot = await getCountFromServer(published);
  return snapshot.data().count;
};
