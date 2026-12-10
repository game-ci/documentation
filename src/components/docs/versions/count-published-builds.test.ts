import { collection, getCountFromServer, query, where } from 'firebase/firestore';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { expectSameQuery, firestore } from '@site/src/test/firestore';
import { countPublishedBuilds } from './count-published-builds';

vi.mock('firebase/firestore', async (importOriginal) => ({
  ...(await importOriginal<typeof import('firebase/firestore')>()),
  getCountFromServer: vi.fn(),
}));

const counted = vi.mocked(getCountFromServer);

describe('countPublishedBuilds', () => {
  beforeEach(() => {
    counted.mockReset();
  });

  it('asks Firestore to count the published builds of a repo version', async () => {
    counted.mockResolvedValue({ data: () => ({ count: 4431 }) } as never);

    expect(await countPublishedBuilds(firestore, '4.0.0')).toBe(4431);

    expect(counted).toHaveBeenCalledTimes(1);
    expectSameQuery(
      counted.mock.calls[0][0],
      query(
        collection(firestore, 'ciBuilds'),
        where('buildInfo.repoVersion', '==', '4.0.0'),
        where('status', '==', 'published'),
      ),
    );
  });

  it('fails with the reason Firestore gives', async () => {
    counted.mockRejectedValue(new Error('Quota exceeded.'));

    await expect(countPublishedBuilds(firestore, '4.0.0')).rejects.toThrow('Quota exceeded.');
  });
});
