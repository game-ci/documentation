import { render } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ImageJobAdminActions from './image-job-admin-actions';

const subscriptions = vi.fn();
let isAdmin = false;

vi.mock('reactfire', () => {
  const query = { where: () => query };
  return {
    useFirestore: () => ({ collection: () => query }),
    useFirestoreCollectionData: () => {
      subscriptions();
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
  });
});
