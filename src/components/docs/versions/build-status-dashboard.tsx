import React, { useEffect, useState } from 'react';
import { collection, query, where } from 'firebase/firestore';
import { useFirestore, useFirestoreCollectionData } from 'reactfire';
import { countPublishedBuilds } from './count-published-builds';
import styles from './build-status-dashboard.module.css';

interface Props {
  selectedRepoVersion: string | undefined;
}

const minutesSinceTimestamp = (
  timestamp?: {
    seconds?: number;
  } | null,
): number | null => {
  if (!timestamp?.seconds) return null;
  const diffMs = Date.now() - timestamp.seconds * 1000;
  return diffMs < 0 ? 0 : Math.floor(diffMs / 60000);
};

const formatAgeMinutes = (minutes: number | null): string => {
  if (minutes === null) return 'n/a';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes === 0 ? `${hours}h` : `${hours}h ${remainingMinutes}m`;
};

type PublishedCount = number | 'loading' | 'unknown';

/**
 * Published builds are nearly all builds (thousands), so they are counted on the server, again
 * whenever one of the streamed builds changes: a build that publishes leaves that stream.
 */
const usePublishedCount = (repoVersion: string, streamedBuildsKey: string): PublishedCount => {
  const firestore = useFirestore();
  // Each count remembers its repo version, so another version's count never shows while loading.
  const [count, setCount] = useState<{ repoVersion: string; published: PublishedCount }>();

  useEffect(() => {
    let current = true;
    countPublishedBuilds(firestore, repoVersion)
      .then((published) => current && setCount({ repoVersion, published }))
      .catch((error: unknown) => {
        console.error(`Could not count published builds for ${repoVersion}`, error);
        if (current) setCount({ repoVersion, published: 'unknown' });
      });
    return () => {
      current = false;
    };
  }, [firestore, repoVersion, streamedBuildsKey]);

  return count?.repoVersion === repoVersion ? count.published : 'loading';
};

const placeholder = '…';

const BuildStatusDashboard = ({ selectedRepoVersion }: Props) => {
  const repoVersion = selectedRepoVersion || '__none__';
  const unpublishedBuilds = query(
    collection(useFirestore(), 'ciBuilds'),
    where('buildInfo.repoVersion', '==', repoVersion),
    where('status', 'in', ['started', 'failed']),
  );

  const { status, data } = useFirestoreCollectionData(unpublishedBuilds, {
    idField: 'NO_ID_FIELD',
  });
  const builds = status === 'loading' ? undefined : data || [];
  const streamedBuildsKey = builds?.map((b) => `${b.NO_ID_FIELD}:${b.status}`).join(',') ?? '';
  const publishedCount = usePublishedCount(repoVersion, streamedBuildsKey);

  if (!selectedRepoVersion) return null;

  const startedBuilds = builds?.filter((b) => b.status === 'started');
  const failedBuilds = builds?.filter((b) => b.status === 'failed');
  const maxedOut = failedBuilds?.filter((b) => (b.meta?.failureCount || 0) >= 15).length ?? 0;
  const startedAges = (startedBuilds ?? [])
    .map((b) => minutesSinceTimestamp(b.meta?.lastBuildStart))
    .filter((minutes): minutes is number => minutes !== null);
  const staleStarted = startedAges.filter((minutes) => minutes >= 45).length;
  const oldestStarted = startedAges.length > 0 ? Math.max(...startedAges) : null;

  const shown = (value: number | undefined | 'loading' | 'unknown') => {
    if (value === undefined || value === 'loading') return placeholder;
    return value === 'unknown' ? 'n/a' : value;
  };
  const published = shown(publishedCount);
  const total =
    builds && typeof publishedCount === 'number'
      ? publishedCount + builds.length
      : shown(builds ? publishedCount : undefined);

  const statStyle = (color: string): React.CSSProperties => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '4px 12px',
    borderRadius: 6,
    border: `1px solid ${color}33`,
    background: `${color}11`,
    fontSize: '0.85em',
    fontWeight: 500,
  });

  return (
    <>
      <style>{`@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          padding: '12px 0',
          alignItems: 'center',
        }}
      >
        <span style={statStyle('#666')}>
          Total: <strong>{total}</strong>
        </span>
        <span style={statStyle('#22c55e')}>
          Published: <strong>{published}</strong>
        </span>
        <span style={statStyle('#3b82f6')}>
          In progress: <strong>{shown(startedBuilds?.length)}</strong>
        </span>
        <span style={statStyle('#ef4444')}>
          Failed: <strong>{shown(failedBuilds?.length)}</strong>
        </span>
        <span className={styles.warnings}>
          {maxedOut > 0 && (
            <span style={statStyle('#b45309')}>
              Stuck (15+): <strong>{maxedOut}</strong>
            </span>
          )}
          {staleStarted > 0 && (
            <span style={statStyle('#92400e')}>
              Started 45m+: <strong>{staleStarted}</strong>
            </span>
          )}
        </span>
        <span style={statStyle('#475569')}>
          Oldest started: <strong>{builds ? formatAgeMinutes(oldestStarted) : placeholder}</strong>
        </span>
        <span
          style={{
            marginLeft: 'auto',
            fontSize: '0.75em',
            opacity: 0.8,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: '#22c55e',
              display: 'inline-block',
              animation: 'pulse 2s ease-in-out infinite',
            }}
          />
          Live
        </span>
      </div>
    </>
  );
};

export default BuildStatusDashboard;
