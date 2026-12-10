import { render, screen } from '@testing-library/react';
import React from 'react';
import { collection, orderBy, query, where } from 'firebase/firestore';
import { describe, expect, it, vi } from 'vitest';

import { expectSameQuery, firestore } from '@site/src/test/firestore';
import UnityVersions from './unity-versions';

const failedJob = {
  NO_ID_FIELD: 'editor-6000.0.1f1-3.2.0',
  status: 'failed',
  editorVersionInfo: { major: 6000, minor: 0, patch: '1f1' },
};

const subscriptions: { query: unknown; options: unknown }[] = [];

vi.mock('reactfire', async () => {
  const { firestore: testFirestore } = await import('@site/src/test/firestore');
  return {
    useFirestore: () => testFirestore,
    useFirestoreCollectionData: (query: unknown, options: unknown) => {
      subscriptions.push({ query, options });
      return { status: 'success', data: [failedJob] };
    },
  };
});

vi.mock('@site/src/components/docs/versions/unity-version', () => ({
  default: ({ data }: { data: { NO_ID_FIELD: string } }) => <div>{data.NO_ID_FIELD}</div>,
}));

describe('UnityVersions', () => {
  it('streams the jobs of the selected repo version, newest editor first, with their ids', () => {
    render(<UnityVersions selectedRepoVersion="3.2.0" searchQuery="" statusFilter="all" />);

    expectSameQuery(
      subscriptions.at(-1)?.query,
      query(
        collection(firestore, 'ciJobs'),
        orderBy('editorVersionInfo.major', 'desc'),
        orderBy('editorVersionInfo.minor', 'desc'),
        orderBy('editorVersionInfo.patch', 'desc'),
        where('repoVersionInfo.version', '==', '3.2.0'),
      ),
    );
    expect(subscriptions.at(-1)?.options).toEqual({ idField: 'NO_ID_FIELD' });
  });

  it('heads the current failures one level below the page title', () => {
    render(<UnityVersions selectedRepoVersion="3.2.0" searchQuery="" statusFilter="all" />);

    expect(screen.getByRole('heading', { name: 'Current failures', level: 2 })).toBeVisible();
  });

  it('heads each major editor version one level below the page title', () => {
    render(<UnityVersions selectedRepoVersion="3.2.0" searchQuery="" statusFilter="all" />);

    expect(screen.getByRole('heading', { name: /6000/, level: 2 })).toBeVisible();
  });
});
