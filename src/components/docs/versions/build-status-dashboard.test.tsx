import { act, render, screen } from '@testing-library/react';
import React from 'react';
import { collection, query, where, type Firestore } from 'firebase/firestore';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { expectSameQuery, firestore } from '@site/src/test/firestore';
import BuildStatusDashboard from './build-status-dashboard';

type Build = {
  NO_ID_FIELD: string;
  status: string;
  meta?: { failureCount?: number; lastBuildStart?: { seconds: number } };
};

let unpublished: { status: string; data?: Build[] } = { status: 'loading' };
const subscriptions: { query: unknown; options: unknown }[] = [];
const countPublishedBuilds =
  vi.fn<(firestore: Firestore, repoVersion: string) => Promise<number>>();

vi.mock('reactfire', async () => {
  const { firestore: testFirestore } = await import('@site/src/test/firestore');
  return {
    useFirestore: () => testFirestore,
    useFirestoreCollectionData: (query: unknown, options: unknown) => {
      subscriptions.push({ query, options });
      return unpublished;
    },
  };
});

vi.mock('./count-published-builds', () => ({
  countPublishedBuilds: (db: Firestore, repoVersion: string) =>
    countPublishedBuilds(db, repoVersion),
}));

const minutesAgo = (minutes: number) => ({ seconds: Math.floor(Date.now() / 1000) - minutes * 60 });

const stat = (label: string) => screen.getByText(`${label}:`).querySelector('strong')?.textContent;

describe('BuildStatusDashboard', () => {
  beforeEach(() => {
    subscriptions.length = 0;
    countPublishedBuilds.mockReset().mockResolvedValue(10);
    unpublished = {
      status: 'success',
      data: [
        { NO_ID_FIELD: 'a', status: 'started', meta: { lastBuildStart: minutesAgo(50) } },
        { NO_ID_FIELD: 'b', status: 'failed', meta: { failureCount: 15 } },
        { NO_ID_FIELD: 'c', status: 'failed', meta: { failureCount: 2 } },
      ],
    };
  });

  afterEach(() => vi.restoreAllMocks());

  it('streams only the builds that are not yet published', () => {
    render(<BuildStatusDashboard selectedRepoVersion="4.0.0" />);

    expectSameQuery(
      subscriptions.at(-1)?.query,
      query(
        collection(firestore, 'ciBuilds'),
        where('buildInfo.repoVersion', '==', '4.0.0'),
        where('status', 'in', ['started', 'failed']),
      ),
    );
    expect(subscriptions.at(-1)?.options).toEqual({ idField: 'NO_ID_FIELD' });
  });

  it('adds the published count from the server to the streamed builds', async () => {
    render(<BuildStatusDashboard selectedRepoVersion="4.0.0" />);

    expect(await screen.findByText('13')).toBeVisible();
    expect(stat('Total')).toBe('13');
    expect(stat('Published')).toBe('10');
    expect(stat('In progress')).toBe('1');
    expect(stat('Failed')).toBe('2');
    expect(stat('Stuck (15+)')).toBe('1');
    expect(stat('Started 45m+')).toBe('1');
    expect(stat('Oldest started')).toBe('50m');
    expect(countPublishedBuilds).toHaveBeenCalledWith(firestore, '4.0.0');
  });

  it('keeps its layout while loading, with placeholders for the numbers', () => {
    unpublished = { status: 'loading' };
    countPublishedBuilds.mockReturnValue(new Promise(() => {}));
    render(<BuildStatusDashboard selectedRepoVersion="4.0.0" />);

    for (const label of ['Total', 'Published', 'In progress', 'Failed', 'Oldest started']) {
      expect(stat(label)).toBe('…');
    }
  });

  it('counts published builds again when a streamed build changes', async () => {
    const { rerender } = render(<BuildStatusDashboard selectedRepoVersion="4.0.0" />);
    await screen.findByText('13');

    countPublishedBuilds.mockResolvedValue(11);
    unpublished = { status: 'success', data: unpublished.data!.slice(1) };
    rerender(<BuildStatusDashboard selectedRepoVersion="4.0.0" />);

    expect(await screen.findByText('11')).toBeVisible();
    expect(stat('Total')).toBe('13');
    expect(countPublishedBuilds).toHaveBeenCalledTimes(2);
  });

  it("never shows another repo version's count while the new one loads", async () => {
    const { rerender } = render(<BuildStatusDashboard selectedRepoVersion="4.0.0" />);
    await screen.findByText('13');

    countPublishedBuilds.mockReturnValue(new Promise(() => {}));
    rerender(<BuildStatusDashboard selectedRepoVersion="3.2.0" />);

    expect(stat('Published')).toBe('…');
    expect(stat('Total')).toBe('…');
  });

  it('reports a failed count and shows the totals as unknown', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    countPublishedBuilds.mockRejectedValue(new Error('quota exceeded'));
    render(<BuildStatusDashboard selectedRepoVersion="4.0.0" />);

    await act(async () => {});

    expect(stat('Published')).toBe('n/a');
    expect(stat('Total')).toBe('n/a');
    expect(stat('Failed')).toBe('2');
    expect(error).toHaveBeenCalledWith(
      'Could not count published builds for 4.0.0',
      expect.any(Error),
    );
  });
});
