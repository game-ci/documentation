import { afterEach, describe, expect, it, vi } from 'vitest';

import config from '@site/src/core/config';
import { countPublishedBuilds } from './firestore-counts';

const respond = (status: number, body: unknown) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(body), { status })),
  );

describe('countPublishedBuilds', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('asks Firestore to count the published builds of a repo version', async () => {
    respond(200, [{ result: { aggregateFields: { published: { integerValue: '4431' } } } }]);

    expect(await countPublishedBuilds('4.0.0')).toBe(4431);

    const [url, init] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      `https://firestore.googleapis.com/v1/projects/${config.firebase.projectId}/databases/(default)/documents:runAggregationQuery?key=${config.firebase.apiKey}`,
    );
    expect(JSON.parse(init.body as string)).toEqual({
      structuredAggregationQuery: {
        structuredQuery: {
          from: [{ collectionId: 'ciBuilds' }],
          where: {
            compositeFilter: {
              op: 'AND',
              filters: [
                {
                  fieldFilter: {
                    field: { fieldPath: 'buildInfo.repoVersion' },
                    op: 'EQUAL',
                    value: { stringValue: '4.0.0' },
                  },
                },
                {
                  fieldFilter: {
                    field: { fieldPath: 'status' },
                    op: 'EQUAL',
                    value: { stringValue: 'published' },
                  },
                },
              ],
            },
          },
        },
        aggregations: [{ alias: 'published', count: {} }],
      },
    });
  });

  it('fails with the reason Firestore gives', async () => {
    respond(429, [{ error: { message: 'Quota exceeded.' } }]);

    await expect(countPublishedBuilds('4.0.0')).rejects.toThrow(
      'Firestore count failed (429): Quota exceeded.',
    );
  });
});
