import { render } from '@testing-library/react';
import React from 'react';
import { collection, query, where } from 'firebase/firestore';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { expectSameQuery, firestore } from '@site/src/test/firestore';
import ImageJobAdminActions from './image-job-admin-actions';

const subscriptions = vi.fn<(query: unknown, options: unknown) => void>();
let isAdmin = false;

vi.mock('reactfire', async () => {
  const { firestore: testFirestore } = await import('@site/src/test/firestore');
  return {
    useFirestore: () => testFirestore,
    useFirestoreCollectionData: (query: unknown, options: unknown) => {
      subscriptions(query, options);
      return { status: 'loading', data: [] };
    },
    useUser: () => ({ data: null }),
  };
});

vi.mock('@site/src/components/auth/safe-auth-check', () => ({
  SimpleAuthCheck: ({
    children,
    fallback,
  }: {
    children: React.ReactNode;
    fallback: React.ReactNode;
  }) => (isAdmin ? children : fallback),
}));

describe('ImageJobAdminActions', () => {
  beforeEach(() => {
    subscriptions.mockReset();
    isAdmin = false;
  });

  it('subscribes to nothing for visitors who are not admins', () => {
    render(<ImageJobAdminActions ciJobId="job" status="failed" />);

    expect(subscriptions).not.toHaveBeenCalled();
  });

  it('subscribes to nothing for jobs that did not fail', () => {
    isAdmin = true;
    render(<ImageJobAdminActions ciJobId="job" status="completed" />);

    expect(subscriptions).not.toHaveBeenCalled();
  });

  it('subscribes to the builds of a failed job for admins', () => {
    isAdmin = true;
    render(<ImageJobAdminActions ciJobId="job" status="failed" />);

    expect(subscriptions).toHaveBeenCalled();
    const [subscribed, options] = subscriptions.mock.lastCall!;
    expectSameQuery(
      subscribed,
      query(collection(firestore, 'ciBuilds'), where('relatedJobId', '==', 'job')),
    );
    expect(options).toEqual({ idField: 'NO_ID_FIELD' });
  });
});
