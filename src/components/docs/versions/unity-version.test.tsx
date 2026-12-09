import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import UnityVersion from './unity-version';

vi.mock('@site/src/components/docs/versions/builds/builds', () => ({
  default: ({ ciJobId }: { ciJobId: string }) => <div>builds of {ciJobId}</div>,
}));
vi.mock('@site/src/components/docs/versions/image-job-admin-actions', () => ({
  default: () => null,
}));
vi.mock('@site/src/components/docs/versions/show-and-copy-change-set-hash-button', () => ({
  default: () => null,
}));

const job = {
  NO_ID_FIELD: 'editor-6000.0.1f1-3.2.0',
  status: 'completed',
  editorVersionInfo: { changeSet: 'abc' },
  repoVersionInfo: { version: '3.2.0' },
  modifiedDate: { seconds: 1_700_000_000 },
};

describe('UnityVersion', () => {
  afterEach(() => vi.useRealTimers());

  it('subscribes to its builds only once it is opened', () => {
    render(<UnityVersion data={job} />);
    expect(screen.queryByText(`builds of ${job.NO_ID_FIELD}`)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(job.NO_ID_FIELD) }));

    expect(screen.getByText(`builds of ${job.NO_ID_FIELD}`)).toBeInTheDocument();
  });

  it('stops animating when it is removed mid-animation', () => {
    vi.useFakeTimers();
    const { unmount } = render(<UnityVersion data={job} />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(job.NO_ID_FIELD) }));

    unmount();

    expect(() => vi.runAllTimers()).not.toThrow();
  });
});
