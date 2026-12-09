import { render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import UnityVersions from './unity-versions';

const failedJob = {
  NO_ID_FIELD: 'editor-6000.0.1f1-3.2.0',
  status: 'failed',
  editorVersionInfo: { major: 6000, minor: 0, patch: '1f1' },
};

vi.mock('reactfire', () => {
  const query = { orderBy: () => query, where: () => query };
  return {
    useFirestore: () => ({ collection: () => query }),
    useFirestoreCollectionData: () => ({ status: 'success', data: [failedJob] }),
  };
});

vi.mock('@site/src/components/docs/versions/unity-version', () => ({
  default: ({ data }: { data: { NO_ID_FIELD: string } }) => <div>{data.NO_ID_FIELD}</div>,
}));

describe('UnityVersions', () => {
  it('heads the current failures one level below the page title', () => {
    render(<UnityVersions selectedRepoVersion="3.2.0" searchQuery="" statusFilter="all" />);

    expect(screen.getByRole('heading', { name: 'Current failures', level: 2 })).toBeVisible();
  });

  it('heads each major editor version one level below the page title', () => {
    render(<UnityVersions selectedRepoVersion="3.2.0" searchQuery="" statusFilter="all" />);

    expect(screen.getByRole('heading', { name: /6000/, level: 2 })).toBeVisible();
  });
});
